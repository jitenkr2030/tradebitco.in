import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// Schema for push notification subscription
const PushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string(),
    auth: z.string(),
  }),
  deviceInfo: z.object({
    platform: z.enum(['web', 'ios', 'android']),
    userAgent: z.string().optional(),
    model: z.string().optional(),
    osVersion: z.string().optional(),
  }).optional(),
});

// Schema for notification preferences
const NotificationPreferencesSchema = z.object({
  priceAlerts: z.boolean().default(true),
  tradeExecutions: z.boolean().default(true),
  socialUpdates: z.boolean().default(true),
  strategyUpdates: z.boolean().default(true),
  marketNews: z.boolean().default(true),
  systemNotifications: z.boolean().default(true),
  quietHours: z.object({
    enabled: z.boolean().default(false),
    startTime: z.string().optional(),
    endTime: z.string().optional(),
  }).optional(),
});

// Schema for sending a push notification
const SendNotificationSchema = z.object({
  userId: z.string().optional(),
  title: z.string().min(1).max(100),
  message: z.string().min(1).max(500),
  type: z.enum(['INFO', 'WARNING', 'ERROR', 'SUCCESS', 'TRADE', 'SYSTEM', 'SECURITY', 'BILLING', 'MARKET', 'PRICE_ALERT']),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).default('NORMAL'),
  data: z.record(z.string(), z.any()).optional(),
  targetUsers: z.array(z.string()).optional(),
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
      case 'subscribe':
        return handleSubscribe(request, session.user.id);
      case 'unsubscribe':
        return handleUnsubscribe(request, session.user.id);
      case 'update-preferences':
        return handleUpdatePreferences(request, session.user.id);
      case 'send-notification':
        return handleSendNotification(request, session.user.id);
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Push notification error:', error);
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
      case 'get-subscriptions':
        return handleGetSubscriptions(session.user.id);
      case 'get-preferences':
        return handleGetPreferences(session.user.id);
      case 'get-history':
        return handleGetNotificationHistory(request, session.user.id);
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Push notification error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function handleSubscribe(request: NextRequest, userId: string) {
  const body = await request.json();
  const validatedData = PushSubscriptionSchema.parse(body);

  // Check if subscription already exists
  const existingSubscription = await db.pushSubscription.findFirst({
    where: {
      userId,
      endpoint: validatedData.endpoint,
    },
  });

  if (existingSubscription) {
    // Update existing subscription
    const updatedSubscription = await db.pushSubscription.update({
      where: { id: existingSubscription.id },
      data: {
        ...validatedData,
        isActive: true,
        lastUsedAt: new Date(),
      },
    });
    return NextResponse.json({ subscription: updatedSubscription });
  }

  // Create new subscription
  const subscription = await db.pushSubscription.create({
    data: {
      userId,
      ...validatedData,
      isActive: true,
      lastUsedAt: new Date(),
    },
  });

  return NextResponse.json({ subscription });
}

async function handleUnsubscribe(request: NextRequest, userId: string) {
  const body = await request.json();
  const { endpoint } = body;

  if (!endpoint) {
    return NextResponse.json({ error: 'Endpoint required' }, { status: 400 });
  }

  await db.pushSubscription.updateMany({
    where: {
      userId,
      endpoint,
    },
    data: {
      isActive: false,
      unsubscribedAt: new Date(),
    },
  });

  return NextResponse.json({ success: true });
}

async function handleUpdatePreferences(request: NextRequest, userId: string) {
  const body = await request.json();
  const validatedData = NotificationPreferencesSchema.parse(body);

  const preferences = await db.notificationPreferences.upsert({
    where: { userId },
    create: {
      userId,
      ...validatedData,
    },
    update: validatedData,
  });

  return NextResponse.json({ preferences });
}

async function handleSendNotification(request: NextRequest, userId: string) {
  const body = await request.json();
  const validatedData = SendNotificationSchema.parse(body);

  // Check if user has permission to send notifications
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  if (!user || !['admin', 'manager'].includes(user.role)) {
    return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
  }

  // Get target subscriptions
  const targetUserIds = (validatedData.targetUsers || [validatedData.userId]).filter((id): id is string => id !== undefined);
  const subscriptions = await db.pushSubscription.findMany({
    where: {
      userId: { in: targetUserIds },
      isActive: true,
    },
  });

  if (subscriptions.length === 0) {
    return NextResponse.json({ message: 'No active subscriptions found' });
  }

  // Send notifications (in a real implementation, this would use a service like Firebase Cloud Messaging)
  const notificationResults = await Promise.allSettled(
    subscriptions.map(async (subscription) => {
      try {
        // Check user preferences
        const preferences = await db.notificationPreferences.findUnique({
          where: { userId: subscription.userId },
        });

        if (preferences && !shouldSendNotification(validatedData.type, preferences)) {
          return { subscriptionId: subscription.id, status: 'ARCHIVED', reason: 'user_preferences' };
        }

        // Create notification record
        const notification = await db.notification.create({
          data: {
            userId: subscription.userId,
            title: validatedData.title,
            message: validatedData.message,
            type: validatedData.type,
            priority: validatedData.priority,
            data: validatedData.data || {},
            status: 'SENT',
          },
        });

        // In a real implementation, this would send the actual push notification
        // For now, we'll just simulate it
        console.log(`Sending notification to user ${subscription.userId}:`, {
          title: validatedData.title,
          message: validatedData.message,
          endpoint: subscription.endpoint,
        });

        return {
          subscriptionId: subscription.id,
          notificationId: notification.id,
          status: 'SENT',
        };
      } catch (error) {
        console.error('Failed to send notification:', error);
        return { subscriptionId: subscription.id, status: 'FAILED', error: error instanceof Error ? error.message : 'Unknown error' };
      }
    })
  );

  const results = notificationResults.map((result, index) => 
    'value' in result 
      ? { ...result.value, subscriptionId: subscriptions[index].id }
      : { status: 'FAILED', error: result.reason, subscriptionId: subscriptions[index].id }
  );

  return NextResponse.json({
    sent: results.filter(r => r.status === 'SENT').length,
    failed: results.filter(r => r.status === 'FAILED').length,
    skipped: results.filter(r => r.status === 'ARCHIVED').length,
    results,
  });
}

async function handleGetSubscriptions(userId: string) {
  const subscriptions = await db.pushSubscription.findMany({
    where: { userId },
    orderBy: { lastUsedAt: 'desc' },
  });

  return NextResponse.json({ subscriptions });
}

async function handleGetPreferences(userId: string) {
  let preferences = await db.notificationPreferences.findUnique({
    where: { userId },
  });

  if (!preferences) {
    // Create default preferences
    preferences = await db.notificationPreferences.create({
      data: {
        userId,
        priceAlerts: true,
        tradeExecutions: true,
        socialUpdates: true,
        strategyUpdates: true,
        marketNews: true,
        systemNotifications: true,
        quietHours: {
          enabled: false,
        },
      },
    });
  }

  return NextResponse.json({ preferences });
}

async function handleGetNotificationHistory(request: NextRequest, userId: string) {
  const { searchParams } = new URL(new URL(request.url).search);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');
  const type = searchParams.get('type');

  const where: any = { userId };
  if (type) {
    where.type = type;
  }

  const [notifications, total] = await Promise.all([
    db.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.notification.count({ where }),
  ]);

  return NextResponse.json({
    notifications,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
}

function shouldSendNotification(type: string, preferences: any): boolean {
  switch (type) {
    case 'PRICE_ALERT':
      return preferences.priceAlerts;
    case 'TRADE':
      return preferences.tradeExecutions;
    case 'SYSTEM':
      return preferences.systemNotifications;
    case 'MARKET':
      return preferences.marketNews;
    default:
      return true;
  }
}