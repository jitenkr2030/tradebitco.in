import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';

export interface Exchange {
  id: string;
  name: string;
  displayName: string;
  logo?: string;
  website?: string;
  apiBaseUrl?: string;
  wsUrl?: string;
  status: 'ACTIVE' | 'MAINTENANCE' | 'DISABLED';
  features: string[]; // ['spot', 'margin', 'futures', 'options']
  supportedPairs: string[];
  fees: {
    trading: number;
    withdrawal: number;
  };
  minAmounts: { [symbol: string]: number };
  rateLimits: {
    requests: number;
    timeframe: string;
  };
}

export interface MarketData {
  symbol: string;
  exchangeId: string;
  price: number;
  priceChange: number;
  priceChangePercent: number;
  volume: number;
  quoteVolume: number;
  high24h: number;
  low24h: number;
  openPrice: number;
  previousClosePrice: number;
  bid: number;
  ask: number;
  spread: number;
  lastUpdate: Date;
}

interface MarketState {
  exchanges: Exchange[];
  selectedExchange: string | null;
  marketData: { [symbol: string]: MarketData };
  topGainers: string[];
  topLosers: string[];
  mostTraded: string[];
  trendingPairs: string[];
  globalMarketStats: {
    totalMarketCap: number;
    btcDominance: number;
    ethDominance: number;
    totalVolume24h: number;
    activeCryptocurrencies: number;
  };
  news: Array<{
    id: string;
    title: string;
    summary: string;
    source: string;
    publishedAt: Date;
    url: string;
    imageUrl?: string;
    sentiment: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
    relatedCoins: string[];
  }>;
  isLoading: boolean;
  error: string | null;
  lastUpdate: Date | null;
}

const initialState: MarketState = {
  exchanges: [],
  selectedExchange: null,
  marketData: {},
  topGainers: [],
  topLosers: [],
  mostTraded: [],
  trendingPairs: [],
  globalMarketStats: {
    totalMarketCap: 0,
    btcDominance: 0,
    ethDominance: 0,
    totalVolume24h: 0,
    activeCryptocurrencies: 0,
  },
  news: [],
  isLoading: false,
  error: null,
  lastUpdate: null
};

// Async thunks
export const fetchExchanges = createAsyncThunk(
  'market/fetchExchanges',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch('http://localhost:3000/api/exchanges');
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch exchanges');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchMarketData = createAsyncThunk(
  'market/fetchMarketData',
  async (params: { symbols?: string[]; exchangeId?: string }, { rejectWithValue }) => {
    try {
      const queryParams = new URLSearchParams();
      if (params.symbols) {
        queryParams.append('symbols', params.symbols.join(','));
      }
      if (params.exchangeId) {
        queryParams.append('exchangeId', params.exchangeId);
      }
      
      const response = await fetch(`http://localhost:3000/api/market-data?${queryParams}`);
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch market data');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchGlobalMarketStats = createAsyncThunk(
  'market/fetchGlobalMarketStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch('http://localhost:3000/api/market-data/global');
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch global market stats');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchTopMovers = createAsyncThunk(
  'market/fetchTopMovers',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch('http://localhost:3000/api/market-data/top-movers');
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch top movers');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchNews = createAsyncThunk(
  'market/fetchNews',
  async (params: { limit?: number; offset?: number; category?: string }, { rejectWithValue }) => {
    try {
      const queryParams = new URLSearchParams();
      if (params.limit) queryParams.append('limit', params.limit.toString());
      if (params.offset) queryParams.append('offset', params.offset.toString());
      if (params.category) queryParams.append('category', params.category);
      
      const response = await fetch(`http://localhost:3000/api/news?${queryParams}`);
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch news');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

const marketSlice = createSlice({
  name: 'market',
  initialState,
  reducers: {
    setSelectedExchange: (state, action: PayloadAction<string | null>) => {
      state.selectedExchange = action.payload;
    },
    updateMarketData: (state, action: PayloadAction<MarketData>) => {
      state.marketData[action.payload.symbol] = action.payload;
      state.lastUpdate = new Date();
    },
    updateMultipleMarketData: (state, action: PayloadAction<MarketData[]>) => {
      action.payload.forEach(data => {
        state.marketData[data.symbol] = data;
      });
      state.lastUpdate = new Date();
    },
    addToWatchlist: (state, action: PayloadAction<string>) => {
      // This could be handled in a separate watchlist slice
    },
    removeFromWatchlist: (state, action: PayloadAction<string>) => {
      // This could be handled in a separate watchlist slice
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch exchanges
      .addCase(fetchExchanges.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchExchanges.fulfilled, (state, action) => {
        state.isLoading = false;
        state.exchanges = action.payload;
        if (!state.selectedExchange && action.payload.length > 0) {
          const activeExchange = action.payload.find(ex => ex.status === 'ACTIVE');
          state.selectedExchange = activeExchange?.id || action.payload[0].id;
        }
      })
      .addCase(fetchExchanges.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Fetch market data
      .addCase(fetchMarketData.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchMarketData.fulfilled, (state, action) => {
        state.isLoading = false;
        state.marketData = { ...state.marketData, ...action.payload };
        state.lastUpdate = new Date();
      })
      .addCase(fetchMarketData.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Fetch global market stats
      .addCase(fetchGlobalMarketStats.fulfilled, (state, action) => {
        state.globalMarketStats = action.payload;
      })
      .addCase(fetchGlobalMarketStats.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Fetch top movers
      .addCase(fetchTopMovers.fulfilled, (state, action) => {
        state.topGainers = action.payload.gainers || [];
        state.topLosers = action.payload.losers || [];
        state.mostTraded = action.payload.mostTraded || [];
        state.trendingPairs = action.payload.trending || [];
      })
      .addCase(fetchTopMovers.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Fetch news
      .addCase(fetchNews.fulfilled, (state, action) => {
        state.news = action.payload;
      })
      .addCase(fetchNews.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const {
  setSelectedExchange,
  updateMarketData,
  updateMultipleMarketData,
  addToWatchlist,
  removeFromWatchlist,
  clearError,
} = marketSlice.actions;

export default marketSlice.reducer;