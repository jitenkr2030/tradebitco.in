import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// Schema for sync data
const SyncDataSchema = z.object({
  entityType: z.enum(['trade', 'portfolio', 'watchlist', 'strategy', 'settings', 'notification']),
  entityId: z.string(),
  action: z.enum(['create', 'update', 'delete']),
  data: z.record(z.string(), z.any()),
  timestamp: z.string().datetime(),
  deviceId: z.string(),
});

// Schema for sync request
const SyncRequestSchema = z.object({
  lastSyncTimestamp: z.string().datetime().optional(),
  deviceInfo: z.object({
    deviceId: z.string(),
    platform: z.enum(['web', 'ios', 'android']),
    version: z.string(),
    model: z.string().optional(),
  }),
  changes: z.array(SyncDataSchema).optional(),
});

// Schema for conflict resolution
const ConflictResolutionSchema = z.object({
  strategy: z.enum(['server_wins', 'client_wins', 'merge', 'manual']),
  resolutionData: z.record(z.string(), z.any()).optional(),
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
      case 'sync':
        return handleSync(request, session.user.id);
      case 'resolve-conflict':
        return handleResolveConflict(request, session.user.id);
      case 'register-device':
        return handleRegisterDevice(request, session.user.id);
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Offline sync error:', error);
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
      case 'get-sync-status':
        return handleGetSyncStatus(session.user.id);
      case 'get-pending-changes':
        return handleGetPendingChanges(session.user.id);
      case 'get-conflicts':
        return handleGetConflicts(session.user.id);
      case 'get-device-info':
        return handleGetDeviceInfo(session.user.id);
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Offline sync error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function handleSync(request: NextRequest, userId: string) {
  const body = await request.json();
  const validatedData = SyncRequestSchema.parse(body);

  // Register or update device
  const device = await db.syncDevice.upsert({
    where: { deviceId: validatedData.deviceInfo.deviceId },
    create: {
      userId,
      deviceId: validatedData.deviceInfo.deviceId,
      platform: validatedData.deviceInfo.platform,
      version: validatedData.deviceInfo.version,
      model: validatedData.deviceInfo.model,
      lastSyncAt: new Date(),
    },
    update: {
      version: validatedData.deviceInfo.version,
      model: validatedData.deviceInfo.model,
      lastSyncAt: new Date(),
    },
  });

  // Get server changes since last sync
  const serverChanges = await getServerChanges(userId, validatedData.lastSyncTimestamp);

  // Process client changes if any
  let clientChangesResult: any[] = [];
  let conflicts: any[] = [];

  if (validatedData.changes && validatedData.changes.length > 0) {
    const result = await processClientChanges(userId, validatedData.changes);
    clientChangesResult = result.processed;
    conflicts = result.conflicts;
  }

  // Update sync status
  await db.syncStatus.upsert({
    where: { userId },
    create: {
      userId,
      lastSyncAt: new Date(),
      deviceId: device.deviceId,
      status: 'completed',
    },
    update: {
      lastSyncAt: new Date(),
      deviceId: device.deviceId,
      status: 'completed',
    },
  });

  return NextResponse.json({
    success: true,
    syncTimestamp: new Date().toISOString(),
    serverChanges,
    processedClientChanges: clientChangesResult.length,
    conflictsCount: conflicts.length,
    conflicts: conflicts.length > 0 ? conflicts : undefined,
  });
}

async function handleResolveConflict(request: NextRequest, userId: string) {
  const body = await request.json();
  const { conflictId, resolution } = body;

  if (!conflictId || !resolution) {
    return NextResponse.json({ error: 'Conflict ID and resolution required' }, { status: 400 });
  }

  const validatedResolution = ConflictResolutionSchema.parse(resolution);

  const conflict = await db.syncConflict.findUnique({
    where: { id: conflictId },
  });

  if (!conflict || conflict.userId !== userId) {
    return NextResponse.json({ error: 'Conflict not found' }, { status: 404 });
  }

  // Apply resolution based on strategy
  let resolvedData;
  switch (validatedResolution.strategy) {
    case 'server_wins':
      resolvedData = conflict.serverData;
      break;
    case 'client_wins':
      resolvedData = conflict.clientData;
      // Apply client data to server
      await applyEntityUpdate(conflict.entityType, conflict.entityId, resolvedData);
      break;
    case 'merge':
      resolvedData = mergeData(conflict.serverData, conflict.clientData, validatedResolution.resolutionData);
      await applyEntityUpdate(conflict.entityType, conflict.entityId, resolvedData);
      break;
    case 'manual':
      resolvedData = validatedResolution.resolutionData;
      await applyEntityUpdate(conflict.entityType, conflict.entityId, resolvedData);
      break;
  }

  // Update conflict status
  await db.syncConflict.update({
    where: { id: conflictId },
    data: {
      status: 'resolved',
      resolvedAt: new Date(),
      resolvedBy: userId,
      resolution: validatedResolution.strategy,
      resolvedData,
    },
  });

  return NextResponse.json({ success: true, resolvedData });
}

async function handleRegisterDevice(request: NextRequest, userId: string) {
  const body = await request.json();
  const { deviceInfo } = body;

  if (!deviceInfo || !deviceInfo.deviceId) {
    return NextResponse.json({ error: 'Device info with deviceId required' }, { status: 400 });
  }

  const device = await db.syncDevice.upsert({
    where: { deviceId: deviceInfo.deviceId },
    create: {
      userId,
      deviceId: deviceInfo.deviceId,
      platform: deviceInfo.platform,
      version: deviceInfo.version,
      model: deviceInfo.model,
      isActive: true,
      registeredAt: new Date(),
    },
    update: {
      platform: deviceInfo.platform,
      version: deviceInfo.version,
      model: deviceInfo.model,
      isActive: true,
      lastSeenAt: new Date(),
    },
  });

  return NextResponse.json({ device });
}

async function handleGetSyncStatus(userId: string) {
  const status = await db.syncStatus.findUnique({
    where: { userId },
  });

  const devices = await db.syncDevice.findMany({
    where: { userId, isActive: true },
    orderBy: { lastSeenAt: 'desc' },
  });

  return NextResponse.json({
    status,
    devices,
    hasPendingChanges: await hasPendingChanges(userId),
    hasConflicts: await hasConflicts(userId),
  });
}

async function handleGetPendingChanges(userId: string) {
  const changes = await db.syncChange.findMany({
    where: { userId, status: 'pending' },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ changes });
}

async function handleGetConflicts(userId: string) {
  const conflicts = await db.syncConflict.findMany({
    where: { userId, status: 'pending' },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ conflicts });
}

async function handleGetDeviceInfo(userId: string) {
  const devices = await db.syncDevice.findMany({
    where: { userId },
    orderBy: { lastSeenAt: 'desc' },
  });

  return NextResponse.json({ devices });
}

// Helper functions
async function getServerChanges(userId: string, lastSyncTimestamp?: string) {
  const where: any = { userId };
  if (lastSyncTimestamp) {
    where.createdAt = { gt: new Date(lastSyncTimestamp) };
  }

  const changes = await db.syncChange.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  });

  return changes;
}

async function processClientChanges(userId: string, changes: any[]) {
  const processed: any[] = [];
  const conflicts: any[] = [];

  for (const change of changes) {
    try {
      // Check for conflicts
      const existingChange = await db.syncChange.findFirst({
        where: {
          userId,
          entityType: change.entityType,
          entityId: change.entityId,
          createdAt: { gt: new Date(change.timestamp) },
        },
      });

      if (existingChange) {
        // Create conflict
        const conflict = await db.syncConflict.create({
          data: {
            userId,
            entityType: change.entityType,
            entityId: change.entityId,
            clientData: change.data,
            serverData: existingChange.data || {},
            clientTimestamp: new Date(change.timestamp),
            serverTimestamp: existingChange.createdAt,
            status: 'pending',
          },
        });
        conflicts.push(conflict);
        continue;
      }

      // Apply the change
      await applyEntityChange(change);

      // Record the change
      const syncChange = await db.syncChange.create({
        data: {
          userId,
          entityType: change.entityType,
          entityId: change.entityId,
          action: change.action,
          data: change.data,
          deviceId: change.deviceId,
          status: 'completed',
        },
      });

      processed.push(syncChange);
    } catch (error) {
      console.error('Failed to process client change:', error);
      // Record failed change
      await db.syncChange.create({
        data: {
          userId,
          entityType: change.entityType,
          entityId: change.entityId,
          action: change.action,
          data: change.data,
          deviceId: change.deviceId,
          status: 'failed',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
      });
    }
  }

  return { processed, conflicts };
}

async function applyEntityChange(change: any) {
  switch (change.entityType) {
    case 'trade':
      await applyTradeChange(change);
      break;
    case 'portfolio':
      await applyPortfolioChange(change);
      break;
    case 'watchlist':
      await applyWatchlistChange(change);
      break;
    case 'strategy':
      await applyStrategyChange(change);
      break;
    case 'settings':
      await applySettingsChange(change);
      break;
    // Add more entity types as needed
  }
}

async function applyTradeChange(change: any) {
  if (change.action === 'create') {
    await db.trade.create({
      data: change.data,
    });
  } else if (change.action === 'update') {
    await db.trade.update({
      where: { id: change.entityId },
      data: change.data,
    });
  } else if (change.action === 'delete') {
    await db.trade.delete({
      where: { id: change.entityId },
    });
  }
}

async function applyPortfolioChange(change: any) {
  if (change.action === 'create') {
    await db.portfolio.create({
      data: change.data,
    });
  } else if (change.action === 'update') {
    await db.portfolio.update({
      where: { id: change.entityId },
      data: change.data,
    });
  } else if (change.action === 'delete') {
    await db.portfolio.delete({
      where: { id: change.entityId },
    });
  }
}

async function applyWatchlistChange(change: any) {
  // Watchlist model not available in current schema
  console.log('Watchlist change not implemented:', change);
  // TODO: Implement watchlist functionality when model is available
}

async function applyStrategyChange(change: any) {
  // TradingStrategy model not available in current schema
  console.log('Strategy change not implemented:', change);
  // TODO: Implement strategy functionality when model is available
}

async function applySettingsChange(change: any) {
  // UserSettings model not available in current schema
  console.log('Settings change not implemented:', change);
  // TODO: Implement settings functionality when model is available
}

async function applyEntityUpdate(entityType: string, entityId: string, data: any) {
  switch (entityType) {
    case 'trade':
      await db.trade.update({
        where: { id: entityId },
        data,
      });
      break;
    case 'portfolio':
      await db.portfolio.update({
        where: { id: entityId },
        data,
      });
      break;
    case 'watchlist':
      // Watchlist model not available in current schema
      console.log('Watchlist update not implemented:', { entityId, data });
      break;
    case 'strategy':
      // TradingStrategy model not available in current schema
      console.log('Strategy update not implemented:', { entityId, data });
      break;
    // Add more entity types as needed
  }
}

function mergeData(serverData: any, clientData: any, resolutionData?: any): any {
  // Simple merge strategy - can be enhanced based on entity type
  if (resolutionData) {
    return { ...serverData, ...clientData, ...resolutionData };
  }
  return { ...serverData, ...clientData };
}

async function hasPendingChanges(userId: string): Promise<boolean> {
  const count = await db.syncChange.count({
    where: { userId, status: 'pending' },
  });
  return count > 0;
}

async function hasConflicts(userId: string): Promise<boolean> {
  const count = await db.syncConflict.count({
    where: { userId, status: 'pending' },
  });
  return count > 0;
}