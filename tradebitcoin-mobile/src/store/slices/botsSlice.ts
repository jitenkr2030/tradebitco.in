import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';

export interface TradingBot {
  id: string;
  name: string;
  description?: string;
  type: 'GRID' | 'DCA' | 'MARTINGALE' | 'ARBITRAGE' | 'MARKET_MAKING' | 'TREND_FOLLOWING' | 'MEAN_REVERSION' | 'CUSTOM';
  strategy: any; // Strategy configuration
  status: 'STOPPED' | 'RUNNING' | 'PAUSED' | 'ERROR' | 'ARCHIVED';
  marketId?: string;
  exchangeAccountId?: string;
  config: any; // Bot configuration parameters
  performance: {
    totalTrades: number;
    winningTrades: number;
    losingTrades: number;
    winRate: number;
    totalProfit: number;
    totalProfitPercent: number;
    maxDrawdown: number;
    sharpeRatio: number;
    averageTradeDuration: number;
    lastUpdate: Date;
  };
  createdAt: Date;
  updatedAt: Date;
  startedAt?: Date;
  stoppedAt?: Date;
}

interface BotsState {
  bots: TradingBot[];
  currentBot: TradingBot | null;
  isLoading: boolean;
  error: string | null;
  selectedBotId: string | null;
  botTemplates: Array<{
    id: string;
    name: string;
    description: string;
    type: TradingBot['type'];
    defaultConfig: any;
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  }>;
}

const initialState: BotsState = {
  bots: [],
  currentBot: null,
  isLoading: false,
  error: null,
  selectedBotId: null,
  botTemplates: [
    {
      id: 'grid-trading',
      name: 'Grid Trading',
      description: 'Place buy and sell orders at regular intervals',
      type: 'GRID',
      defaultConfig: {
        gridSize: 5,
        gridSpacing: 0.5,
        baseAmount: 100,
        orderType: 'LIMIT'
      },
      riskLevel: 'LOW'
    },
    {
      id: 'dca-bot',
      name: 'Dollar Cost Averaging',
      description: 'Buy fixed amounts at regular intervals',
      type: 'DCA',
      defaultConfig: {
        amount: 50,
        interval: 'DAILY',
        maxOrders: 100
      },
      riskLevel: 'LOW'
    },
    {
      id: 'trend-following',
      name: 'Trend Following',
      description: 'Follow market trends with dynamic strategies',
      type: 'TREND_FOLLOWING',
      defaultConfig: {
        timeframe: '1h',
        indicators: ['RSI', 'MACD'],
        riskLevel: 'MEDIUM'
      },
      riskLevel: 'MEDIUM'
    },
    {
      id: 'arbitrage',
      name: 'Arbitrage',
      description: 'Exploit price differences across exchanges',
      type: 'ARBITRAGE',
      defaultConfig: {
        exchanges: [],
        minProfitPercent: 0.5,
        maxSlippage: 0.2
      },
      riskLevel: 'HIGH'
    }
  ]
};

// Async thunks
export const fetchBots = createAsyncThunk(
  'bots/fetchBots',
  async (_, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://localhost:3000/api/bots', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch bots');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchBot = createAsyncThunk(
  'bots/fetchBot',
  async (botId: string, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:3000/api/bots/${botId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch bot');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const createBot = createAsyncThunk(
  'bots/createBot',
  async (botData: {
    name: string;
    description?: string;
    type: TradingBot['type'];
    strategy: any;
    config: any;
    marketId?: string;
    exchangeAccountId?: string;
  }, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://localhost:3000/api/bots', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(botData),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to create bot');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const startBot = createAsyncThunk(
  'bots/startBot',
  async (botId: string, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:3000/api/bots/${botId}/start`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to start bot');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const stopBot = createAsyncThunk(
  'bots/stopBot',
  async (botId: string, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:3000/api/bots/${botId}/stop`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to stop bot');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const pauseBot = createAsyncThunk(
  'bots/pauseBot',
  async (botId: string, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:3000/api/bots/${botId}/pause`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to pause bot');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteBot = createAsyncThunk(
  'bots/deleteBot',
  async (botId: string, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:3000/api/bots/${botId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete bot');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

const botsSlice = createSlice({
  name: 'bots',
  initialState,
  reducers: {
    setSelectedBot: (state, action: PayloadAction<string | null>) => {
      state.selectedBotId = action.payload;
    },
    setCurrentBot: (state, action: PayloadAction<TradingBot | null>) => {
      state.currentBot = action.payload;
    },
    updateBotPerformance: (state, action: PayloadAction<{
      botId: string;
      performance: Partial<TradingBot['performance']>;
    }>) => {
      const bot = state.bots.find(b => b.id === action.payload.botId);
      if (bot) {
        bot.performance = { ...bot.performance, ...action.payload.performance };
      }
      if (state.currentBot?.id === action.payload.botId) {
        state.currentBot.performance = { ...state.currentBot.performance, ...action.payload.performance };
      }
    },
    updateBotStatus: (state, action: PayloadAction<{
      botId: string;
      status: TradingBot['status'];
      timestamp?: Date;
    }>) => {
      const bot = state.bots.find(b => b.id === action.payload.botId);
      if (bot) {
        bot.status = action.payload.status;
        if (action.payload.status === 'RUNNING') {
          bot.startedAt = action.payload.timestamp || new Date();
          bot.stoppedAt = undefined;
        } else if (action.payload.status === 'STOPPED') {
          bot.stoppedAt = action.payload.timestamp || new Date();
        }
      }
      if (state.currentBot?.id === action.payload.botId) {
        state.currentBot.status = action.payload.status;
      }
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch bots
      .addCase(fetchBots.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchBots.fulfilled, (state, action) => {
        state.isLoading = false;
        state.bots = action.payload;
      })
      .addCase(fetchBots.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Fetch single bot
      .addCase(fetchBot.fulfilled, (state, action) => {
        state.currentBot = action.payload;
        const index = state.bots.findIndex(b => b.id === action.payload.id);
        if (index !== -1) {
          state.bots[index] = action.payload;
        } else {
          state.bots.push(action.payload);
        }
      })
      .addCase(fetchBot.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Create bot
      .addCase(createBot.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createBot.fulfilled, (state, action) => {
        state.isLoading = false;
        state.bots.push(action.payload);
      })
      .addCase(createBot.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Start bot
      .addCase(startBot.fulfilled, (state, action) => {
        const bot = state.bots.find(b => b.id === action.payload.id);
        if (bot) {
          bot.status = 'RUNNING';
          bot.startedAt = new Date();
          bot.stoppedAt = undefined;
        }
        if (state.currentBot?.id === action.payload.id) {
          state.currentBot.status = 'RUNNING';
        }
      })
      .addCase(startBot.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Stop bot
      .addCase(stopBot.fulfilled, (state, action) => {
        const bot = state.bots.find(b => b.id === action.payload.id);
        if (bot) {
          bot.status = 'STOPPED';
          bot.stoppedAt = new Date();
        }
        if (state.currentBot?.id === action.payload.id) {
          state.currentBot.status = 'STOPPED';
        }
      })
      .addCase(stopBot.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Pause bot
      .addCase(pauseBot.fulfilled, (state, action) => {
        const bot = state.bots.find(b => b.id === action.payload.id);
        if (bot) {
          bot.status = 'PAUSED';
        }
        if (state.currentBot?.id === action.payload.id) {
          state.currentBot.status = 'PAUSED';
        }
      })
      .addCase(pauseBot.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Delete bot
      .addCase(deleteBot.fulfilled, (state, action) => {
        state.bots = state.bots.filter(b => b.id !== action.payload.id);
        if (state.currentBot?.id === action.payload.id) {
          state.currentBot = null;
        }
        if (state.selectedBotId === action.payload.id) {
          state.selectedBotId = null;
        }
      })
      .addCase(deleteBot.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const {
  setSelectedBot,
  setCurrentBot,
  updateBotPerformance,
  updateBotStatus,
  clearError,
} = botsSlice.actions;

export default botsSlice.reducer;