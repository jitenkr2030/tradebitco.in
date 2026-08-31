import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import Stripe from 'stripe';

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2022-11-15' })
  : null;

// Schema for subscription plan
const SubscriptionPlanSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500),
  price: z.number().positive(),
  currency: z.string().default('USD'),
  interval: z.enum(['day', 'week', 'month', 'year']),
  intervalCount: z.number().int().positive().default(1),
  trialPeriodDays: z.number().int().min(0).optional(),
  features: z.array(z.string()).default([]),
  metadata: z.record(z.string(), z.any()).optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

// Schema for subscription management
const SubscriptionManagementSchema = z.object({
  action: z.enum(['upgrade', 'downgrade', 'cancel', 'resume', 'change_plan']),
  planId: z.string().optional(),
  prorationBehavior: z.enum(['create_prorations', 'none', 'always_invoice']).default('create_prorations'),
  effectiveImmediately: z.boolean().default(false),
  reason: z.string().optional(),
});

// Schema for access control
const AccessControlSchema = z.object({
  resource: z.string(),
  action: z.enum(['read', 'write', 'delete', 'manage']),
  conditions: z.record(z.string(), z.any()).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    switch (action) {
      case 'create-plan':
        return handleCreatePlan(request, session.user.id);
      case 'update-plan':
        return handleUpdatePlan(request, session.user.id);
      case 'manage-subscription':
        return handleManageSubscription(request, session.user.id);
      case 'check-access':
        return handleCheckAccess(request, session.user.id);
      case 'grant-access':
        return handleGrantAccess(request, session.user.id);
      case 'revoke-access':
        return handleRevokeAccess(request, session.user.id);
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Subscription management error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    switch (action) {
      case 'get-plans':
        return handleGetPlans();
      case 'get-subscription':
        return handleGetSubscription(session.user.id);
      case 'get-access-rules':
        return handleGetAccessRules(session.user.id);
      case 'get-usage':
        return handleGetUsage(request, session.user.id);
      case 'get-invoices':
        return handleGetInvoices(session.user.id);
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Subscription management error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function handleCreatePlan(request: NextRequest, userId: string) {
  // Check if user has admin permissions
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  if (!user || !['admin'].includes(user.role)) {
    return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
  }

  const body = await request.json();
  const validatedData = SubscriptionPlanSchema.parse(body);

  // Create Stripe product and price
  const product = await stripe.products.create({
    name: validatedData.name,
    description: validatedData.description,
    metadata: {
      features: JSON.stringify(validatedData.features),
    },
  });

  const price = await stripe.prices.create({
    product: product.id,
    unit_amount: Math.round(validatedData.price * 100), // Convert to cents
    currency: validatedData.currency,
    recurring: {
      interval: validatedData.interval,
      interval_count: validatedData.intervalCount,
    },
  });

  // Create plan in database
  const plan = await db.subscriptionPlan.create({
    data: {
      name: validatedData.name,
      description: validatedData.description,
      price: validatedData.price,
      currency: validatedData.currency,
      interval: validatedData.interval,
      intervalCount: validatedData.intervalCount,
      trialPeriodDays: validatedData.trialPeriodDays,
      features: validatedData.features,
      metadata: validatedData.metadata,
      isActive: validatedData.isActive,
      sortOrder: validatedData.sortOrder,
      stripeProductId: product.id,
      stripePriceId: price.id,
    },
  });

  return NextResponse.json({ plan });
}

async function handleUpdatePlan(request: NextRequest, userId: string) {
  // Check if user has admin permissions
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  if (!user || !['admin'].includes(user.role)) {
    return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
  }

  const body = await request.json();
  const { planId, ...updateData } = body;

  if (!planId) {
    return NextResponse.json({ error: 'Plan ID required' }, { status: 400 });
  }

  const validatedData = SubscriptionPlanSchema.partial().parse(updateData);

  const existingPlan = await db.subscriptionPlan.findUnique({
    where: { id: planId },
  });

  if (!existingPlan) {
    return NextResponse.json({ error: 'Plan not found' }, { status: 404 });
  }

  // Update Stripe product if needed
  if (validatedData.name || validatedData.description || validatedData.features) {
    await stripe.products.update(existingPlan.stripeProductId!, {
      name: validatedData.name || existingPlan.name,
      description: validatedData.description || existingPlan.description,
      metadata: {
        features: JSON.stringify(validatedData.features || existingPlan.features),
      },
    });
  }

  // Update plan in database
  const updatedPlan = await db.subscriptionPlan.update({
    where: { id: planId },
    data: validatedData,
  });

  return NextResponse.json({ plan: updatedPlan });
}

async function handleManageSubscription(request: NextRequest, userId: string) {
  const body = await request.json();
  const validatedData = SubscriptionManagementSchema.parse(body);

  const userSubscription = await db.subscription.findUnique({
    where: { userId },
    include: {
      plan: true,
    },
  });

  if (!userSubscription) {
    return NextResponse.json({ error: 'No active subscription found' }, { status: 404 });
  }

  switch (validatedData.action) {
    case 'upgrade':
    case 'downgrade':
    case 'change_plan':
      if (!validatedData.planId) {
        return NextResponse.json({ error: 'Plan ID required for plan change' }, { status: 400 });
      }
      return handleChangePlan(userId, userSubscription, validatedData);

    case 'cancel':
      return handleCancelSubscription(userId, userSubscription, validatedData);

    case 'resume':
      return handleResumeSubscription(userId, userSubscription, validatedData);

    default:
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  }
}

async function handleChangePlan(userId: string, currentSubscription: any, data: any) {
  const newPlan = await db.subscriptionPlan.findUnique({
    where: { id: data.planId },
  });

  if (!newPlan) {
    return NextResponse.json({ error: 'New plan not found' }, { status: 404 });
  }

  // Create Stripe subscription update
  const subscription = await stripe.subscriptions.update(
    currentSubscription.stripeSubscriptionId!,
    {
      items: [{
        id: currentSubscription.stripeSubscriptionItemId!,
        price: newPlan.stripePriceId!,
      }],
      proration_behavior: data.prorationBehavior,
    }
  ) as any;

  // Update database
  const updatedSubscription = await db.subscription.update({
    where: { userId },
    data: {
      planId: newPlan.id,
      stripeSubscriptionId: subscription.id,
      stripeSubscriptionItemId: subscription.items.data[0].id,
      currentPeriodStart: new Date(subscription.current_period_start! * 1000),
      currentPeriodEnd: new Date(subscription.current_period_end! * 1000),
      status: subscription.status,
    },
    include: {
      plan: true,
    },
  });

  return NextResponse.json({ subscription: updatedSubscription });
}

async function handleCancelSubscription(userId: string, subscription: any, data: any) {
  const stripeSubscription = await stripe.subscriptions.update(
    subscription.stripeSubscriptionId!,
    {
      cancel_at_period_end: true,
    }
  );

  const updatedSubscription = await db.subscription.update({
    where: { userId },
    data: {
      cancelAtPeriodEnd: true,
      status: stripeSubscription.status,
    },
  });

  return NextResponse.json({ subscription: updatedSubscription });
}

async function handleResumeSubscription(userId: string, subscription: any, data: any) {
  const stripeSubscription = await stripe.subscriptions.update(
    subscription.stripeSubscriptionId!,
    {
      cancel_at_period_end: false,
    }
  );

  const updatedSubscription = await db.subscription.update({
    where: { userId },
    data: {
      cancelAtPeriodEnd: false,
      status: stripeSubscription.status,
    },
  });

  return NextResponse.json({ subscription: updatedSubscription });
}

async function handleCheckAccess(request: NextRequest, userId: string) {
  const body = await request.json();
  const validatedData = AccessControlSchema.parse(body);

  const hasAccess = await checkUserAccess(userId, validatedData.resource, validatedData.action, validatedData.conditions);

  return NextResponse.json({ hasAccess });
}

async function handleGrantAccess(request: NextRequest, userId: string) {
  // Check if user has admin permissions
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  if (!user || !['admin', 'manager'].includes(user.role)) {
    return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
  }

  const body = await request.json();
  const { targetUserId, resource, action, conditions, expiresAt } = body;

  if (!targetUserId || !resource || !action) {
    return NextResponse.json({ error: 'Target user ID, resource, and action required' }, { status: 400 });
  }

  const accessRule = await db.accessRule.create({
    data: {
      userId: targetUserId,
      resource,
      action,
      conditions: conditions || {},
      grantedBy: userId,
      expiresAt,
    },
  });

  return NextResponse.json({ accessRule });
}

async function handleRevokeAccess(request: NextRequest, userId: string) {
  // Check if user has admin permissions
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  if (!user || !['admin', 'manager'].includes(user.role)) {
    return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
  }

  const body = await request.json();
  const { ruleId } = body;

  if (!ruleId) {
    return NextResponse.json({ error: 'Rule ID required' }, { status: 400 });
  }

  await db.accessRule.delete({
    where: { id: ruleId },
  });

  return NextResponse.json({ success: true });
}

async function handleGetPlans() {
  const plans = await db.subscriptionPlan.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
  });

  return NextResponse.json({ plans });
}

async function handleGetSubscription(userId: string) {
  const subscription = await db.subscription.findUnique({
    where: { userId },
    include: {
      plan: true,
    },
  });

  return NextResponse.json({ subscription });
}

async function handleGetAccessRules(userId: string) {
  const rules = await db.accessRule.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ rules });
}

async function handleGetUsage(request: NextRequest, userId: string) {
  const { searchParams } = new URL(request.url);
  const period = searchParams.get('period') || 'month';

  const startDate = new Date();
  switch (period) {
    case 'week':
      startDate.setDate(startDate.getDate() - 7);
      break;
    case 'month':
      startDate.setMonth(startDate.getMonth() - 1);
      break;
    case 'year':
      startDate.setFullYear(startDate.getFullYear() - 1);
      break;
  }

  const usage = await db.usageTracking.findMany({
    where: {
      userId,
      timestamp: { gte: startDate },
    },
    orderBy: { timestamp: 'desc' },
  });

  // Aggregate usage by resource
  const aggregatedUsage = usage.reduce((acc, item) => {
    const key = `${item.resource}:${item.action}`;
    if (!acc[key]) {
      acc[key] = {
        resource: item.resource,
        action: item.action,
        count: 0,
        lastUsed: null,
      };
    }
    acc[key].count += 1;
    if (!acc[key].lastUsed || item.timestamp > acc[key].lastUsed) {
      acc[key].lastUsed = item.timestamp;
    }
    return acc;
  }, {});

  return NextResponse.json({
    usage: Object.values(aggregatedUsage),
    period,
    totalRequests: usage.length,
  });
}

async function handleGetInvoices(userId: string) {
  const invoices = await db.invoice.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ invoices });
}

// Helper function to check user access
async function checkUserAccess(userId: string, resource: string, action: string, conditions?: any): Promise<boolean> {
  // Check subscription-based access
  const subscription = await db.subscription.findUnique({
    where: { userId },
    include: {
      plan: true,
    },
  });

  if (subscription && subscription.plan) {
    const planFeatures = Array.isArray(subscription.plan.features) 
      ? subscription.plan.features 
      : (typeof subscription.plan.features === 'string' 
          ? JSON.parse(subscription.plan.features) 
          : []);
    const requiredFeature = `${resource}:${action}`;
    
    if (planFeatures.includes(requiredFeature) || planFeatures.includes(`${resource}:*`)) {
      return true;
    }
  }

  // Check explicit access rules
  const accessRules = await db.accessRule.findMany({
    where: {
      userId,
      resource,
      action: { in: [action, '*'] },
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: new Date() } },
      ],
    },
  });

  if (accessRules.length > 0) {
    // Check conditions if provided
    if (conditions) {
      for (const rule of accessRules) {
        if (await checkConditions(rule.conditions, conditions)) {
          return true;
        }
      }
    } else {
      return true;
    }
  }

  // Check role-based access
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  if (user) {
    const roleAccess = getRoleAccess(user.role);
    if (roleAccess[resource]?.includes(action)) {
      return true;
    }
  }

  return false;
}

// Helper function to check conditions
async function checkConditions(ruleConditions: any, requestConditions: any): Promise<boolean> {
  // Simple condition checking - can be enhanced based on requirements
  for (const [key, value] of Object.entries(ruleConditions)) {
    if (requestConditions[key] !== value) {
      return false;
    }
  }
  return true;
}

// Helper function to get role-based access
function getRoleAccess(role: string): Record<string, string[]> {
  const roleAccessMap: Record<string, Record<string, string[]>> = {
    admin: {
      '*': ['*'],
    },
    manager: {
      'billing': ['read', 'write', 'manage'],
      'users': ['read', 'write'],
      'trading': ['*'],
      'analytics': ['*'],
    },
    trader: {
      'trading': ['read', 'write'],
      'portfolio': ['read', 'write'],
      'analytics': ['read'],
    },
    investor: {
      'portfolio': ['read'],
      'analytics': ['read'],
      'reports': ['read'],
    },
  };

  return roleAccessMap[role] || {};
}