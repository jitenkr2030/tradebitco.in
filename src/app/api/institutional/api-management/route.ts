import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { randomUUID } from 'crypto';
import { Prisma } from '@prisma/client';

// Schema for API key management
const ApiKeySchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  permissions: z.array(z.string()).default(['read']),
  rateLimit: z.object({
    requestsPerMinute: z.number().int().min(1).default(60),
    requestsPerHour: z.number().int().min(1).default(3600),
    requestsPerDay: z.number().int().min(1).default(86400),
  }).optional(),
  ipWhitelist: z.array(z.string()).default([]),
  allowedEndpoints: z.array(z.string()).default(['*']),
  expiresAt: z.date().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});

// Schema for API usage analytics
const ApiUsageSchema = z.object({
  endpoint: z.string(),
  method: z.string(),
  statusCode: z.number().int(),
  responseTime: z.number(),
  requestSize: z.number().optional(),
  responseSize: z.number().optional(),
  userAgent: z.string().optional(),
  ipAddress: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});

// Schema for white-label configuration
const WhiteLabelConfigSchema = z.object({
  companyName: z.string().min(1).max(100),
  domain: z.string().url(),
  branding: z.object({
    logo: z.string().url().optional(),
    primaryColor: z.string().default('#3B82F6'),
    secondaryColor: z.string().default('#10B981'),
    accentColor: z.string().default('#F59E0B'),
    fontFamily: z.string().default('Inter'),
  }).optional(),
  customization: z.object({
    hidePlatformBranding: z.boolean().default(false),
    customCSS: z.string().default(''),
    customJavaScript: z.string().default(''),
    features: z.object({
      showPricing: z.boolean().default(true),
      showMarketplace: z.boolean().default(true),
      showSocialTrading: z.boolean().default(true),
      showAdvancedAnalytics: z.boolean().default(true),
      showAIAssistant: z.boolean().default(true),
      customFeatures: z.array(z.string()).default([]),
    }).optional(),
    restrictions: z.object({
      maxUsers: z.number().int().optional(),
      maxApiKeys: z.number().int().optional(),
      allowedFeatures: z.array(z.string()).default(['*']),
      restrictedEndpoints: z.array(z.string()).default([]),
    }).optional(),
  }).optional(),
  emailConfiguration: z.object({
    fromEmail: z.string().email(),
    fromName: z.string().default('Support'),
    smtpConfig: z.object({
      host: z.string(),
      port: z.number().int(),
      username: z.string(),
      password: z.string(),
      useTLS: z.boolean().default(true),
    }).optional(),
    templates: z.record(z.string(), z.string()).optional(),
  }).optional(),
  webhookConfiguration: z.object({
    endpoints: z.array(z.object({
      url: z.string().url(),
      events: z.array(z.string()),
      secret: z.string(),
    })).default([]),
  }).optional(),
  status: z.enum(['active', 'inactive', 'suspended']).default('active'),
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
      case 'create-api-key':
        return handleCreateApiKey(request, session.user.id);
      case 'update-api-key':
        return handleUpdateApiKey(request, session.user.id);
      case 'revoke-api-key':
        return handleRevokeApiKey(request, session.user.id);
      case 'rotate-api-key':
        return handleRotateApiKey(request, session.user.id);
      case 'create-white-label':
        return handleCreateWhiteLabel(request, session.user.id);
      case 'update-white-label':
        return handleUpdateWhiteLabel(request, session.user.id);
      case 'test-webhook':
        return handleTestWebhook(request, session.user.id);
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Institutional features error:', error);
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
      case 'get-api-keys':
        return handleGetApiKeys(session.user.id);
      case 'get-api-key':
        return handleGetApiKey(request, session.user.id);
      case 'get-api-usage':
        return handleGetApiUsage(request, session.user.id);
      case 'get-api-analytics':
        return handleGetApiAnalytics(request, session.user.id);
      case 'get-white-labels':
        return handleGetWhiteLabels(session.user.id);
      case 'get-white-label':
        return handleGetWhiteLabel(request, session.user.id);
      case 'get-webhook-logs':
        return handleGetWebhookLogs(request, session.user.id);
      case 'get-rate-limit-status':
        return handleGetRateLimitStatus(request, session.user.id);
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Institutional features error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function handleCreateApiKey(request: NextRequest, userId: string) {
  const body = await request.json();
  const validatedData = ApiKeySchema.parse(body);

  // Check if user has institutional access
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { role: true, subscription: { include: { plan: true } } },
  });

  if (!user || !['admin', 'manager'].includes(user.role)) {
    return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
  }

  // Generate API key and secret
  const apiKey = `pk_${randomUUID()}`;
  const apiSecret = `sk_${randomUUID()}`;

  const apiKeyRecord = await db.apiKey.create({
    data: {
      name: validatedData.name,
      description: validatedData.description,
      permissions: JSON.stringify(validatedData.permissions),
      rateLimit: validatedData.rateLimit ? JSON.stringify(validatedData.rateLimit) : Prisma.JsonNull,
      ipWhitelist: JSON.stringify(validatedData.ipWhitelist),
      allowedEndpoints: JSON.stringify(validatedData.allowedEndpoints),
      expiresAt: validatedData.expiresAt,
      metadata: validatedData.metadata ? JSON.stringify(validatedData.metadata) : Prisma.JsonNull,
      userId,
      apiKey,
      apiSecret,
      isActive: true,
      lastUsedAt: null,
      usageCount: 0,
    },
  });

  // Return the secret only once
  return NextResponse.json({
    apiKey: apiKeyRecord,
    apiSecret, // Only returned on creation
  });
}

async function handleUpdateApiKey(request: NextRequest, userId: string) {
  const body = await request.json();
  const { keyId, ...updateData } = body;

  if (!keyId) {
    return NextResponse.json({ error: 'Key ID required' }, { status: 400 });
  }

  const existingKey = await db.apiKey.findUnique({
    where: { id: keyId },
    select: { userId: true },
  });

  if (!existingKey || existingKey.userId !== userId) {
    return NextResponse.json({ error: 'API key not found' }, { status: 404 });
  }

  const validatedData = ApiKeySchema.partial().parse(updateData);

  const updatedKey = await db.apiKey.update({
    where: { id: keyId },
    data: validatedData,
  });

  return NextResponse.json({ apiKey: updatedKey });
}

async function handleRevokeApiKey(request: NextRequest, userId: string) {
  const body = await request.json();
  const { keyId, reason } = body;

  if (!keyId) {
    return NextResponse.json({ error: 'Key ID required' }, { status: 400 });
  }

  const existingKey = await db.apiKey.findUnique({
    where: { id: keyId },
    select: { userId: true },
  });

  if (!existingKey || existingKey.userId !== userId) {
    return NextResponse.json({ error: 'API key not found' }, { status: 404 });
  }

  await db.apiKey.update({
    where: { id: keyId },
    data: {
      isActive: false,
      revokedAt: new Date(),
      revokeReason: reason,
    },
  });

  return NextResponse.json({ success: true });
}

async function handleRotateApiKey(request: NextRequest, userId: string) {
  const body = await request.json();
  const { keyId } = body;

  if (!keyId) {
    return NextResponse.json({ error: 'Key ID required' }, { status: 400 });
  }

  const existingKey = await db.apiKey.findUnique({
    where: { id: keyId },
    select: { userId: true },
  });

  if (!existingKey || existingKey.userId !== userId) {
    return NextResponse.json({ error: 'API key not found' }, { status: 404 });
  }

  // Generate new secret
  const newApiSecret = `sk_${randomUUID()}`;

  const updatedKey = await db.apiKey.update({
    where: { id: keyId },
    data: {
      apiSecret: newApiSecret,
      rotatedAt: new Date(),
    },
  });

  return NextResponse.json({
    apiKey: updatedKey,
    apiSecret: newApiSecret, // Only returned on rotation
  });
}

async function handleCreateWhiteLabel(request: NextRequest, userId: string) {
  const body = await request.json();
  const validatedData = WhiteLabelConfigSchema.parse(body);

  // Check if user has admin permissions
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  if (!user || !['admin'].includes(user.role)) {
    return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
  }

  // Check if domain already exists
  const existingWhiteLabel = await db.whiteLabelConfig.findUnique({
    where: { domain: validatedData.domain },
  });

  if (existingWhiteLabel) {
    return NextResponse.json({ error: 'Domain already configured' }, { status: 400 });
  }

  const whiteLabel = await db.whiteLabelConfig.create({
    data: {
      companyName: validatedData.companyName,
      domain: validatedData.domain,
      branding: validatedData.branding ? JSON.stringify(validatedData.branding) : Prisma.JsonNull,
      customization: validatedData.customization ? JSON.stringify(validatedData.customization) : Prisma.JsonNull,
      emailConfiguration: validatedData.emailConfiguration ? JSON.stringify(validatedData.emailConfiguration) : Prisma.JsonNull,
      webhookConfiguration: validatedData.webhookConfiguration ? JSON.stringify(validatedData.webhookConfiguration) : Prisma.JsonNull,
      status: validatedData.status,
      userId,
    },
  });

  return NextResponse.json({ whiteLabel });
}

async function handleUpdateWhiteLabel(request: NextRequest, userId: string) {
  const body = await request.json();
  const { configId, ...updateData } = body;

  if (!configId) {
    return NextResponse.json({ error: 'Config ID required' }, { status: 400 });
  }

  const existingConfig = await db.whiteLabelConfig.findUnique({
    where: { id: configId },
    select: { userId: true },
  });

  if (!existingConfig || existingConfig.userId !== userId) {
    return NextResponse.json({ error: 'White label config not found' }, { status: 404 });
  }

  const validatedData = WhiteLabelConfigSchema.partial().parse(updateData);

  const updatedConfig = await db.whiteLabelConfig.update({
    where: { id: configId },
    data: validatedData,
  });

  return NextResponse.json({ whiteLabel: updatedConfig });
}

async function handleTestWebhook(request: NextRequest, userId: string) {
  const body = await request.json();
  const { url, secret, event } = body;

  if (!url || !secret || !event) {
    return NextResponse.json({ error: 'URL, secret, and event required' }, { status: 400 });
  }

  // Test webhook by sending a ping event
  const testPayload = {
    event: 'ping',
    timestamp: new Date().toISOString(),
    data: {
      message: 'Webhook test successful',
      test: true,
    },
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Secret': secret,
        'User-Agent': 'TradingPlatform-Webhook/1.0',
      },
      body: JSON.stringify(testPayload),
    });

    const result = {
      success: response.ok,
      status: response.status,
      statusText: response.statusText,
      responseTime: Date.now(),
    };

    // Log the test
    await db.webhookLog.create({
      data: {
        userId,
        url,
        event: 'ping',
        payload: testPayload,
        response: result,
        status: response.ok ? 'success' : 'failed',
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    await db.webhookLog.create({
      data: {
        userId,
        url,
        event: 'ping',
        payload: testPayload,
        response: { error: error instanceof Error ? error.message : 'Unknown error' },
        status: 'failed',
      },
    });

    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

async function handleGetApiKeys(userId: string) {
  const apiKeys = await db.apiKey.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      description: true,
      apiKey: true,
      permissions: true,
      rateLimit: true,
      ipWhitelist: true,
      allowedEndpoints: true,
      isActive: true,
      expiresAt: true,
      lastUsedAt: true,
      usageCount: true,
      createdAt: true,
      updatedAt: true,
      // Don't return the secret
    },
  });

  return NextResponse.json({ apiKeys });
}

async function handleGetApiKey(request: NextRequest, userId: string) {
  const { searchParams } = new URL(request.url);
  const keyId = searchParams.get('id');

  if (!keyId) {
    return NextResponse.json({ error: 'Key ID required' }, { status: 400 });
  }

  const apiKey = await db.apiKey.findUnique({
    where: { id: keyId, userId },
    select: {
      id: true,
      name: true,
      description: true,
      apiKey: true,
      permissions: true,
      rateLimit: true,
      ipWhitelist: true,
      allowedEndpoints: true,
      isActive: true,
      expiresAt: true,
      lastUsedAt: true,
      usageCount: true,
      createdAt: true,
      updatedAt: true,
      // Don't return the secret
    },
  });

  if (!apiKey) {
    return NextResponse.json({ error: 'API key not found' }, { status: 404 });
  }

  return NextResponse.json({ apiKey });
}

async function handleGetApiUsage(request: NextRequest, userId: string) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '50');
  const keyId = searchParams.get('keyId');
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');

  const where: any = { userId };
  if (keyId) where.apiKeyId = keyId;
  if (startDate || endDate) {
    where.timestamp = {};
    if (startDate) where.timestamp.gte = new Date(startDate);
    if (endDate) where.timestamp.lte = new Date(endDate);
  }

  const [usage, total] = await Promise.all([
    db.apiUsage.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.apiUsage.count({ where }),
  ]);

  return NextResponse.json({
    usage,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
}

async function handleGetApiAnalytics(request: NextRequest, userId: string) {
  const { searchParams } = new URL(request.url);
  const period = searchParams.get('period') || '7d'; // 7d, 30d, 90d, 1y

  const startDate = new Date();
  switch (period) {
    case '7d':
      startDate.setDate(startDate.getDate() - 7);
      break;
    case '30d':
      startDate.setDate(startDate.getDate() - 30);
      break;
    case '90d':
      startDate.setDate(startDate.getDate() - 90);
      break;
    case '1y':
      startDate.setFullYear(startDate.getFullYear() - 1);
      break;
  }

  // Get usage statistics
  const usageStats = await db.apiUsage.groupBy({
    by: ['statusCode'],
    where: {
      userId,
      timestamp: { gte: startDate },
    },
    _count: {
      id: true,
    },
  });

  // Get endpoint usage
  const endpointStats = await db.apiUsage.groupBy({
    by: ['endpoint'],
    where: {
      userId,
      timestamp: { gte: startDate },
    },
    _count: {
      id: true,
    },
    _avg: {
      responseTime: true,
    },
  });

  // Get daily usage
  const dailyUsage = await db.apiUsage.groupBy({
    by: ['timestamp'],
    where: {
      userId,
      timestamp: { gte: startDate },
    },
    _count: {
      id: true,
    },
  });

  // Calculate aggregate statistics
  const totalRequests = usageStats.reduce((sum, stat) => sum + stat._count.id, 0);
  const successRate = usageStats.find(stat => stat.statusCode < 400)?._count.id || 0;
  const errorRate = totalRequests - successRate;
  const avgResponseTime = endpointStats.reduce((sum, stat) => sum + (stat._avg.responseTime || 0), 0) / endpointStats.length;

  return NextResponse.json({
    period,
    totalRequests,
    successRate: totalRequests > 0 ? (successRate / totalRequests) * 100 : 0,
    errorRate: totalRequests > 0 ? (errorRate / totalRequests) * 100 : 0,
    avgResponseTime: avgResponseTime || 0,
    usageStats,
    endpointStats,
    dailyUsage,
  });
}

async function handleGetWhiteLabels(userId: string) {
  const whiteLabels = await db.whiteLabelConfig.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ whiteLabels });
}

async function handleGetWhiteLabel(request: NextRequest, userId: string) {
  const { searchParams } = new URL(request.url);
  const configId = searchParams.get('id');

  if (!configId) {
    return NextResponse.json({ error: 'Config ID required' }, { status: 400 });
  }

  const whiteLabel = await db.whiteLabelConfig.findUnique({
    where: { id: configId, userId },
  });

  if (!whiteLabel) {
    return NextResponse.json({ error: 'White label config not found' }, { status: 404 });
  }

  return NextResponse.json({ whiteLabel });
}

async function handleGetWebhookLogs(request: NextRequest, userId: string) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '50');
  const url = searchParams.get('url');

  const where: any = { userId };
  if (url) where.url = { contains: url };

  const [logs, total] = await Promise.all([
    db.webhookLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.webhookLog.count({ where }),
  ]);

  return NextResponse.json({
    logs,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
}

async function handleGetRateLimitStatus(request: NextRequest, userId: string) {
  const { searchParams } = new URL(request.url);
  const apiKey = searchParams.get('apiKey');

  if (!apiKey) {
    return NextResponse.json({ error: 'API key required' }, { status: 400 });
  }

  const keyRecord = await db.apiKey.findUnique({
    where: { apiKey },
    select: {
      rateLimit: true,
      usageCount: true,
      lastUsedAt: true,
    },
  });

  if (!keyRecord) {
    return NextResponse.json({ error: 'API key not found' }, { status: 404 });
  }

  // Calculate current usage (simplified - in production, use Redis or similar)
  const now = new Date();
  const oneMinuteAgo = new Date(now.getTime() - 60 * 1000);
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const [minuteUsage, hourUsage, dayUsage] = await Promise.all([
    db.apiUsage.count({
      where: {
        apiKeyId: apiKey,
        timestamp: { gte: oneMinuteAgo },
      },
    }),
    db.apiUsage.count({
      where: {
        apiKeyId: apiKey,
        timestamp: { gte: oneHourAgo },
      },
    }),
    db.apiUsage.count({
      where: {
        apiKeyId: apiKey,
        timestamp: { gte: oneDayAgo },
      },
    }),
  ]);

  const rateLimit = keyRecord.rateLimit ? JSON.parse(keyRecord.rateLimit as string) : null;

  return NextResponse.json({
    rateLimit,
    currentUsage: {
      perMinute: minuteUsage,
      perHour: hourUsage,
      perDay: dayUsage,
    },
    remaining: {
      perMinute: rateLimit ? Math.max(0, rateLimit.requestsPerMinute - minuteUsage) : 0,
      perHour: rateLimit ? Math.max(0, rateLimit.requestsPerHour - hourUsage) : 0,
      perDay: rateLimit ? Math.max(0, rateLimit.requestsPerDay - dayUsage) : 0,
    },
    usageCount: keyRecord.usageCount,
    lastUsedAt: keyRecord.lastUsedAt,
  });
}