import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';

export interface Order {
  id: string;
  type: 'MARKET' | 'LIMIT' | 'STOP' | 'STOP_LIMIT' | 'TAKE_PROFIT' | 'TAKE_PROFIT_LIMIT' | 'TRAILING_STOP' | 'OCO' | 'ICEBERG';
  side: 'BUY' | 'SELL';
  amount: number;
  price?: number;
  status: 'PENDING' | 'OPEN' | 'PARTIALLY_FILLED' | 'FILLED' | 'CANCELLED' | 'EXPIRED' | 'REJECTED';
  filledAmount: number;
  filledPrice?: number;
  fee?: number;
  feeCurrency?: string;
  clientOrderId?: string;
  exchangeOrderId?: string;
  leverage?: number;
  stopPrice?: number;
  takeProfitPrice?: number;
  stopLossPrice?: number;
  timeInForce?: 'GTC' | 'IOC' | 'FOK';
  createdAt: Date;
  updatedAt: Date;
  executedAt?: Date;
  marketId: string;
  exchangeId: string;
}

export interface Trade {
  id: string;
  orderId?: string;
  botId?: string;
  side: 'BUY' | 'SELL';
  amount: number;
  price: number;
  fee?: number;
  feeCurrency?: string;
  exchangeTradeId?: string;
  createdAt: Date;
  marketId: string;
  exchangeId: string;
}

export interface Market {
  id: string;
  symbol: string; // e.g., BTCUSDT
  baseAsset: string;
  quoteAsset: string;
  exchangeId: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'DELISTED';
  minPrice?: number;
  maxPrice?: number;
  tickSize?: number;
  stepSize?: number;
  lastPrice: number;
  priceChange: number;
  priceChangePercent: number;
  volume: number;
  quoteVolume: number;
  high24h: number;
  low24h: number;
  openPrice: number;
  previousClosePrice: number;
  lastUpdate: Date;
}

interface TradingState {
  // Current market data
  markets: Market[];
  currentMarket: Market | null;
  watchlist: string[];
  
  // Orders and trades
  orders: Order[];
  trades: Trade[];
  orderHistory: Order[];
  
  // Trading interface
  selectedExchange: string;
  selectedPair: string;
  orderType: 'MARKET' | 'LIMIT' | 'STOP' | 'STOP_LIMIT' | 'TAKE_PROFIT' | 'TAKE_PROFIT_LIMIT' | 'TRAILING_STOP' | 'OCO';
  orderSide: 'BUY' | 'SELL';
  orderAmount: number;
  orderPrice?: number;
  orderStopPrice?: number;
  orderTakeProfitPrice?: number;
  leverage: number;
  
  // Real-time data
  realTimePrices: { [symbol: string]: number };
  orderBook: {
    bids: Array<[number, number]>;
    asks: Array<[number, number]>;
  };
  recentTrades: Array<{
    price: number;
    amount: number;
    side: 'BUY' | 'SELL';
    timestamp: Date;
  }>;
  
  // UI state
  isLoading: boolean;
  error: string | null;
  connectionStatus: 'CONNECTED' | 'DISCONNECTED' | 'RECONNECTING';
  
  // Chart data
  chartData: Array<{
    timestamp: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
  }>;
  chartTimeframe: '1m' | '5m' | '15m' | '1h' | '4h' | '1d' | '1w';
}

const initialState: TradingState = {
  markets: [],
  currentMarket: null,
  watchlist: [],
  orders: [],
  trades: [],
  orderHistory: [],
  selectedExchange: 'binance',
  selectedPair: 'BTC/USDT',
  orderType: 'LIMIT',
  orderSide: 'BUY',
  orderAmount: 0,
  orderPrice: undefined,
  orderStopPrice: undefined,
  orderTakeProfitPrice: undefined,
  leverage: 1,
  realTimePrices: {},
  orderBook: {
    bids: [],
    asks: []
  },
  recentTrades: [],
  isLoading: false,
  error: null,
  connectionStatus: 'DISCONNECTED',
  chartData: [],
  chartTimeframe: '1h'
};

// Async thunks
export const fetchMarkets = createAsyncThunk(
  'trading/fetchMarkets',
  async (exchangeId: string, { rejectWithValue }) => {
    try {
      const response = await fetch(`http://localhost:3000/api/markets/${exchangeId}`);
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch markets');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const placeOrder = createAsyncThunk(
  'trading/placeOrder',
  async (orderData: {
    marketId: string;
    type: string;
    side: string;
    amount: number;
    price?: number;
    stopPrice?: number;
    takeProfitPrice?: number;
    leverage?: number;
    timeInForce?: string;
  }, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://localhost:3000/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(orderData),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Order placement failed');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchOrders = createAsyncThunk(
  'trading/fetchOrders',
  async (_, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://localhost:3000/api/orders', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch orders');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const cancelOrder = createAsyncThunk(
  'trading/cancelOrder',
  async (orderId: string, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:3000/api/orders/${orderId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Order cancellation failed');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchChartData = createAsyncThunk(
  'trading/fetchChartData',
  async ({ symbol, timeframe }: { symbol: string; timeframe: string }, { rejectWithValue }) => {
    try {
      const response = await fetch(`http://localhost:3000/api/market-data/candles/${symbol}?timeframe=${timeframe}`);
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch chart data');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

const tradingSlice = createSlice({
  name: 'trading',
  initialState,
  reducers: {
    setSelectedExchange: (state, action: PayloadAction<string>) => {
      state.selectedExchange = action.payload;
    },
    setSelectedPair: (state, action: PayloadAction<string>) => {
      state.selectedPair = action.payload;
    },
    setCurrentMarket: (state, action: PayloadAction<Market | null>) => {
      state.currentMarket = action.payload;
    },
    updateOrderType: (state, action: PayloadAction<TradingState['orderType']>) => {
      state.orderType = action.payload;
    },
    updateOrderSide: (state, action: PayloadAction<TradingState['orderSide']>) => {
      state.orderSide = action.payload;
    },
    updateOrderAmount: (state, action: PayloadAction<number>) => {
      state.orderAmount = action.payload;
    },
    updateOrderPrice: (state, action: PayloadAction<number | undefined>) => {
      state.orderPrice = action.payload;
    },
    updateOrderStopPrice: (state, action: PayloadAction<number | undefined>) => {
      state.orderStopPrice = action.payload;
    },
    updateOrderTakeProfitPrice: (state, action: PayloadAction<number | undefined>) => {
      state.orderTakeProfitPrice = action.payload;
    },
    updateLeverage: (state, action: PayloadAction<number>) => {
      state.leverage = action.payload;
    },
    addToWatchlist: (state, action: PayloadAction<string>) => {
      if (!state.watchlist.includes(action.payload)) {
        state.watchlist.push(action.payload);
      }
    },
    removeFromWatchlist: (state, action: PayloadAction<string>) => {
      state.watchlist = state.watchlist.filter(symbol => symbol !== action.payload);
    },
    updateRealTimePrice: (state, action: PayloadAction<{ symbol: string; price: number }>) => {
      state.realTimePrices[action.payload.symbol] = action.payload.price;
    },
    updateOrderBook: (state, action: PayloadAction<TradingState['orderBook']>) => {
      state.orderBook = action.payload;
    },
    addTrade: (state, action: PayloadAction<Trade>) => {
      state.trades.unshift(action.payload);
    },
    updateConnectionStatus: (state, action: PayloadAction<TradingState['connectionStatus']>) => {
      state.connectionStatus = action.payload;
    },
    setChartTimeframe: (state, action: PayloadAction<TradingState['chartTimeframe']>) => {
      state.chartTimeframe = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch markets
      .addCase(fetchMarkets.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchMarkets.fulfilled, (state, action) => {
        state.isLoading = false;
        state.markets = action.payload;
      })
      .addCase(fetchMarkets.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Place order
      .addCase(placeOrder.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(placeOrder.fulfilled, (state, action) => {
        state.isLoading = false;
        state.orders.unshift(action.payload);
      })
      .addCase(placeOrder.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Fetch orders
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.orders = action.payload;
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Cancel order
      .addCase(cancelOrder.fulfilled, (state, action) => {
        const index = state.orders.findIndex(order => order.id === action.payload.id);
        if (index !== -1) {
          state.orders[index] = action.payload;
        }
      })
      .addCase(cancelOrder.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Fetch chart data
      .addCase(fetchChartData.fulfilled, (state, action) => {
        state.chartData = action.payload;
      })
      .addCase(fetchChartData.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const {
  setSelectedExchange,
  setSelectedPair,
  setCurrentMarket,
  updateOrderType,
  updateOrderSide,
  updateOrderAmount,
  updateOrderPrice,
  updateOrderStopPrice,
  updateOrderTakeProfitPrice,
  updateLeverage,
  addToWatchlist,
  removeFromWatchlist,
  updateRealTimePrice,
  updateOrderBook,
  addTrade,
  updateConnectionStatus,
  setChartTimeframe,
  clearError,
} = tradingSlice.actions;

export default tradingSlice.reducer;