import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// Schema for strategy listing
const StrategyListingSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().min(1).max(2000),
  category: z.enum(['trend_following', 'mean_reversion', 'momentum', 'arbitrage', 'market_making', 'scalping', 'swing', 'position', 'options', 'futures', 'degen', 'ai_ml']),
  tags: z.array(z.string()).default([]),
  price: z.number().min(0),
  currency: z.string().default('USD'),
  licenseType: z.enum(['perpetual', 'subscription', 'rental', 'free']),
  licenseDuration: z.number().int().positive().optional(), // in days for subscription/rental
  maxCopies: z.number().int().min(-1).default(-1), // -1 for unlimited
  strategyData: z.object({
    entryConditions: z.array(z.any()),
    exitConditions: z.array(z.any()),
    riskManagement: z.record(z.string(), z.any()),
    parameters: z.record(z.string(), z.any()),
    backtestResults: z.record(z.string(), z.any()).optional(),
    expectedReturn: z.number().optional(),
    maxDrawdown: z.number().optional(),
    sharpeRatio: z.number().optional(),
    winRate: z.number().optional(),
  }),
  requirements: z.object({
    minCapital: z.number().min(0).optional(),
    exchanges: z.array(z.string()).optional(),
    assets: z.array(z.string()).optional(),
    timeframes: z.array(z.string()).optional(),
    skillLevel: z.enum(['beginner', 'intermediate', 'advanced', 'expert']).optional(),
  }).optional(),
  media: z.array(z.object({
    type: z.enum(['image', 'video', 'document']),
    url: z.string().url(),
    description: z.string().optional(),
  })).optional(),
  isPublic: z.boolean().default(true),
  allowModifications: z.boolean().default(false),
  revenueShare: z.number().min(0).max(100).default(0), // percentage for marketplace
  status: z.enum(['draft', 'pending_review', 'published', 'rejected', 'archived']).default('draft'),
});

// Schema for strategy purchase
const StrategyPurchaseSchema = z.object({
  listingId: z.string(),
  licenseType: z.enum(['perpetual', 'subscription', 'rental']),
  duration: z.number().int().positive().optional(), // for subscription/rental
  paymentMethod: z.string().optional(),
});

// Schema for strategy review
const StrategyReviewSchema = z.object({
  listingId: z.string(),
  rating: z.number().int().min(1).max(5),
  title: z.string().min(1).max(100),
  content: z.string().min(1).max(1000),
  performance: z.number().min(1).max(5).optional(),
  easeOfUse: z.number().min(1).max(5).optional(),
  support: z.number().min(1).max(5).optional(),
  valueForMoney: z.number().min(1).max(5).optional(),
});

// Schema for licensing
const LicenseSchema = z.object({
  strategyId: z.string(),
  userId: z.string(),
  type: z.enum(['perpetual', 'subscription', 'rental', 'trial']),
  duration: z.number().int().positive().optional(),
  maxUsage: z.number().int().min(-1).default(-1), // -1 for unlimited
  allowedModifications: z.boolean().default(false),
  allowedRedistribution: z.boolean().default(false),
  expiresAt: z.date().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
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
      case 'create-listing':
        return handleCreateListing(request, session.user.id);
      case 'update-listing':
        return handleUpdateListing(request, session.user.id);
      case 'purchase-strategy':
        return handlePurchaseStrategy(request, session.user.id);
      case 'create-review':
        return handleCreateReview(request, session.user.id);
      case 'create-license':
        return handleCreateLicense(request, session.user.id);
      case 'request-refund':
        return handleRequestRefund(request, session.user.id);
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Strategy marketplace error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    switch (action) {
      case 'get-listings':
        return handleGetListings(request);
      case 'get-listing':
        return handleGetListing(request);
      case 'get-my-listings':
        if (!session?.user?.id) {
          return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return handleGetMyListings(session.user.id);
      case 'get-my-purchases':
        if (!session?.user?.id) {
          return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return handleGetMyPurchases(session.user.id);
      case 'get-reviews':
        return handleGetReviews(request);
      case 'get-categories':
        return handleGetCategories();
      case 'get-revenue-report':
        if (!session?.user?.id) {
          return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return handleGetRevenueReport(session.user.id, request);
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Strategy marketplace error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function handleCreateListing(request: NextRequest, userId: string) {
  const body = await request.json();
  const validatedData = StrategyListingSchema.parse(body);

  // Check if user has permission to create listings
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { role: true, emailVerified: true },
  });

  if (!user || !user.emailVerified) {
    return NextResponse.json({ error: 'Email verification required' }, { status: 403 });
  }

  // Create strategy listing
  const listing = await db.strategyListing.create({
    data: {
      ...validatedData,
      sellerId: userId,
      strategyData: validatedData.strategyData,
      requirements: validatedData.requirements || {},
      media: validatedData.media || [],
    },
    include: {
      seller: {
        select: {
          id: true,
          name: true,
          avatar: true,
        },
      },
    },
  });

  // Create initial license for the seller
  await db.strategyLicense.create({
    data: {
      strategyId: listing.id,
      userId: userId,
      type: 'perpetual',
      maxUsage: -1,
      allowedModifications: true,
      allowedRedistribution: false,
      status: 'active',
    },
  });

  return NextResponse.json({ listing });
}

async function handleUpdateListing(request: NextRequest, userId: string) {
  const body = await request.json();
  const { listingId, ...updateData } = body;

  if (!listingId) {
    return NextResponse.json({ error: 'Listing ID required' }, { status: 400 });
  }

  const existingListing = await db.strategyListing.findUnique({
    where: { id: listingId },
    select: { sellerId: true, status: true },
  });

  if (!existingListing || existingListing.sellerId !== userId) {
    return NextResponse.json({ error: 'Listing not found or access denied' }, { status: 404 });
  }

  if (existingListing.status === 'published') {
    return NextResponse.json({ error: 'Cannot update published listing' }, { status: 400 });
  }

  const validatedData = StrategyListingSchema.partial().parse(updateData);

  const updatedListing = await db.strategyListing.update({
    where: { id: listingId },
    data: validatedData,
    include: {
      seller: {
        select: {
          id: true,
          name: true,
          avatar: true,
        },
      },
    },
  });

  return NextResponse.json({ listing: updatedListing });
}

async function handlePurchaseStrategy(request: NextRequest, userId: string) {
  const body = await request.json();
  const validatedData = StrategyPurchaseSchema.parse(body);

  const listing = await db.strategyListing.findUnique({
    where: { id: validatedData.listingId },
    include: {
      seller: true,
    },
  });

  if (!listing || listing.status !== 'published') {
    return NextResponse.json({ error: 'Strategy not available' }, { status: 404 });
  }

  if (listing.sellerId === userId) {
    return NextResponse.json({ error: 'Cannot purchase your own strategy' }, { status: 400 });
  }

  // Check if user already has an active license
  const existingLicense = await db.strategyLicense.findFirst({
    where: {
      strategyId: listing.id,
      userId: userId,
      status: 'active',
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: new Date() } },
      ],
    },
  });

  if (existingLicense) {
    return NextResponse.json({ error: 'Already have an active license' }, { status: 400 });
  }

  // Check if max copies limit reached
  if (listing.maxCopies > 0) {
    const activeLicenses = await db.strategyLicense.count({
      where: {
        strategyId: listing.id,
        status: 'active',
      },
    });

    if (activeLicenses >= listing.maxCopies) {
      return NextResponse.json({ error: 'Maximum copies sold' }, { status: 400 });
    }
  }

  // Calculate price based on license type
  let finalPrice = listing.price;
  if (validatedData.licenseType === 'subscription' && validatedData.duration) {
    finalPrice = (listing.price / 30) * validatedData.duration; // Daily rate calculation
  } else if (validatedData.licenseType === 'rental' && validatedData.duration) {
    finalPrice = (listing.price / 365) * validatedData.duration; // Daily rate calculation
  }

  // Create purchase record
  const purchase = await db.strategyPurchase.create({
    data: {
      strategyId: listing.id,
      buyerId: userId,
      sellerId: listing.sellerId,
      amount: finalPrice,
      currency: listing.currency,
      licenseType: validatedData.licenseType,
      duration: validatedData.duration,
      status: 'pending',
    },
  });

  // In a real implementation, this would integrate with payment processing
  // For now, we'll simulate successful payment
  const updatedPurchase = await db.strategyPurchase.update({
    where: { id: purchase.id },
    data: {
      status: 'completed',
      completedAt: new Date(),
    },
  });

  // Create license
  const expiresAt = validatedData.duration 
    ? new Date(Date.now() + validatedData.duration * 24 * 60 * 60 * 1000)
    : null;

  const license = await db.strategyLicense.create({
    data: {
      strategyId: listing.id,
      userId: userId,
      type: validatedData.licenseType,
      duration: validatedData.duration,
      maxUsage: -1,
      allowedModifications: listing.allowModifications,
      allowedRedistribution: false,
      expiresAt,
      status: 'active',
      purchaseId: purchase.id,
    },
  });

  // Process revenue sharing
  if (listing.revenueShare > 0) {
    const platformRevenue = finalPrice * (listing.revenueShare / 100);
    const sellerRevenue = finalPrice - platformRevenue;

    await db.revenueShare.create({
      data: {
        strategyId: listing.id,
        purchaseId: purchase.id,
        sellerId: listing.sellerId,
        amount: sellerRevenue,
        platformAmount: platformRevenue,
        percentage: listing.revenueShare,
        status: 'pending',
      },
    });
  }

  return NextResponse.json({ purchase: updatedPurchase, license });
}

async function handleCreateReview(request: NextRequest, userId: string) {
  const body = await request.json();
  const validatedData = StrategyReviewSchema.parse(body);

  // Check if user has purchased the strategy
  const purchase = await db.strategyPurchase.findFirst({
    where: {
      strategyId: validatedData.listingId,
      buyerId: userId,
      status: 'completed',
    },
  });

  if (!purchase) {
    return NextResponse.json({ error: 'Must purchase strategy to review' }, { status: 403 });
  }

  // Check if user already reviewed
  const existingReview = await db.strategyReview.findFirst({
    where: {
      strategyId: validatedData.listingId,
      userId: userId,
    },
  });

  if (existingReview) {
    return NextResponse.json({ error: 'Already reviewed this strategy' }, { status: 400 });
  }

  const review = await db.strategyReview.create({
    data: {
      ...validatedData,
      strategyId: validatedData.listingId,
      userId: userId,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          avatar: true,
        },
      },
    },
  });

  // Update listing rating
  await updateListingRating(validatedData.listingId);

  return NextResponse.json({ review });
}

async function handleCreateLicense(request: NextRequest, userId: string) {
  const body = await request.json();
  const validatedData = LicenseSchema.parse(body);

  // Check if user has permission (admin or strategy owner)
  const strategy = await db.strategyListing.findUnique({
    where: { id: validatedData.strategyId },
    select: { sellerId: true },
  });

  if (!strategy) {
    return NextResponse.json({ error: 'Strategy not found' }, { status: 404 });
  }

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  if (!user || (strategy.sellerId !== userId && !['admin'].includes(user.role))) {
    return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
  }

  const license = await db.strategyLicense.create({
    data: validatedData,
  });

  return NextResponse.json({ license });
}

async function handleRequestRefund(request: NextRequest, userId: string) {
  const body = await request.json();
  const { purchaseId, reason } = body;

  if (!purchaseId) {
    return NextResponse.json({ error: 'Purchase ID required' }, { status: 400 });
  }

  const purchase = await db.strategyPurchase.findUnique({
    where: { id: purchaseId },
    include: {
      strategy: true,
    },
  });

  if (!purchase || purchase.buyerId !== userId) {
    return NextResponse.json({ error: 'Purchase not found' }, { status: 404 });
  }

  if (purchase.status !== 'completed') {
    return NextResponse.json({ error: 'Purchase not eligible for refund' }, { status: 400 });
  }

  // Check refund policy (e.g., within 14 days)
  const purchaseDate = new Date(purchase.completedAt!);
  const now = new Date();
  const daysSincePurchase = Math.floor((now.getTime() - purchaseDate.getTime()) / (1000 * 60 * 60 * 24));

  if (daysSincePurchase > 14) {
    return NextResponse.json({ error: 'Refund period expired' }, { status: 400 });
  }

  const refund = await db.strategyRefund.create({
    data: {
      purchaseId,
      userId,
      amount: purchase.amount,
      currency: purchase.currency,
      reason,
      status: 'pending',
    },
  });

  return NextResponse.json({ refund });
}

async function handleGetListings(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');
  const category = searchParams.get('category');
  const minPrice = searchParams.get('minPrice');
  const maxPrice = searchParams.get('maxPrice');
  const sortBy = searchParams.get('sortBy') || 'createdAt';
  const sortOrder = searchParams.get('sortOrder') || 'desc';

  const where: any = { status: 'published' };
  if (category) where.category = category;
  if (minPrice || maxPrice) {
    where.price = {};
    if (minPrice) where.price.gte = parseFloat(minPrice);
    if (maxPrice) where.price.lte = parseFloat(maxPrice);
  }

  const [listings, total] = await Promise.all([
    db.strategyListing.findMany({
      where,
      include: {
        seller: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
        reviews: {
          select: {
            rating: true,
          },
        },
        _count: {
          select: {
            purchases: true,
            reviews: true,
          },
        },
      },
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.strategyListing.count({ where }),
  ]);

  // Calculate average ratings
  const listingsWithRatings = listings.map(listing => ({
    ...listing,
    averageRating: listing.reviews.length > 0 
      ? listing.reviews.reduce((sum, review) => sum + review.rating, 0) / listing.reviews.length
      : 0,
  }));

  return NextResponse.json({
    listings: listingsWithRatings,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
}

async function handleGetListing(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const listingId = searchParams.get('id');

  if (!listingId) {
    return NextResponse.json({ error: 'Listing ID required' }, { status: 400 });
  }

  const listing = await db.strategyListing.findUnique({
    where: { id: listingId },
    include: {
      seller: {
        select: {
          id: true,
          name: true,
          avatar: true,
        },
      },
      reviews: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              avatar: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
      _count: {
        select: {
          purchases: true,
          reviews: true,
        },
      },
    },
  });

  if (!listing) {
    return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
  }

  // Calculate average rating
  const averageRating = listing.reviews.length > 0
    ? listing.reviews.reduce((sum, review) => sum + review.rating, 0) / listing.reviews.length
    : 0;

  return NextResponse.json({
    listing: {
      ...listing,
      averageRating,
    },
  });
}

async function handleGetMyListings(userId: string) {
  const listings = await db.strategyListing.findMany({
    where: { sellerId: userId },
    include: {
      reviews: {
        select: {
          rating: true,
        },
      },
      _count: {
        select: {
          purchases: true,
          reviews: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const listingsWithRatings = listings.map(listing => ({
    ...listing,
    averageRating: listing.reviews.length > 0 
      ? listing.reviews.reduce((sum, review) => sum + review.rating, 0) / listing.reviews.length
      : 0,
  }));

  return NextResponse.json({ listings: listingsWithRatings });
}

async function handleGetMyPurchases(userId: string) {
  const purchases = await db.strategyPurchase.findMany({
    where: { buyerId: userId },
    include: {
      strategy: {
        include: {
          seller: {
            select: {
              id: true,
              name: true,
              avatar: true,
            },
          },
        },
      },
      license: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ purchases });
}

async function handleGetReviews(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const listingId = searchParams.get('listingId');
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');

  const where = listingId ? { strategyId: listingId } : {};

  const [reviews, total] = await Promise.all([
    db.strategyReview.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.strategyReview.count({ where }),
  ]);

  return NextResponse.json({
    reviews,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
}

async function handleGetCategories() {
  const categories = [
    { id: 'trend_following', name: 'Trend Following', description: 'Strategies that follow market trends' },
    { id: 'mean_reversion', name: 'Mean Reversion', description: 'Strategies based on price returning to mean' },
    { id: 'momentum', name: 'Momentum', description: 'Strategies based on price momentum' },
    { id: 'arbitrage', name: 'Arbitrage', description: 'Strategies exploiting price differences' },
    { id: 'market_making', name: 'Market Making', description: 'Strategies providing liquidity' },
    { id: 'scalping', name: 'Scalping', description: 'High-frequency short-term strategies' },
    { id: 'swing', name: 'Swing Trading', description: 'Medium-term trading strategies' },
    { id: 'position', name: 'Position Trading', description: 'Long-term trading strategies' },
    { id: 'options', name: 'Options Trading', description: 'Strategies using options' },
    { id: 'futures', name: 'Futures Trading', description: 'Strategies using futures' },
    { id: 'degen', name: 'DeFi / Degen', description: 'High-risk DeFi strategies' },
    { id: 'ai_ml', name: 'AI / ML', description: 'Machine learning based strategies' },
  ];

  return NextResponse.json({ categories });
}

async function handleGetRevenueReport(userId: string, request: NextRequest) {
  const { searchParams } = new URL(new URL(request.url).search);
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

  const revenueShares = await db.revenueShare.findMany({
    where: {
      sellerId: userId,
      createdAt: { gte: startDate },
    },
    include: {
      strategy: {
        select: {
          name: true,
        },
      },
      purchase: {
        select: {
          buyerId: true,
          createdAt: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const totalRevenue = revenueShares.reduce((sum, share) => sum + share.amount, 0);
  const totalPlatformRevenue = revenueShares.reduce((sum, share) => sum + share.platformAmount, 0);

  return NextResponse.json({
    revenueShares,
    totalRevenue,
    totalPlatformRevenue,
    period,
  });
}

// Helper function to update listing rating
async function updateListingRating(listingId: string) {
  const reviews = await db.strategyReview.findMany({
    where: { strategyId: listingId },
    select: { rating: true },
  });

  if (reviews.length === 0) return;

  const averageRating = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;

  await db.strategyListing.update({
    where: { id: listingId },
    data: {
      averageRating,
      totalReviews: reviews.length,
    },
  });
}