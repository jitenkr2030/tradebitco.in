import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';

export interface PortfolioAsset {
  id: string;
  assetId: string;
  symbol: string;
  name: string;
  amount: number;
  avgPrice: number;
  currentPrice: number;
  value: number;
  costBasis: number;
  currentAllocation: number;
  targetAllocation?: number;
  acquisitionDate: Date;
  profitLoss: number;
  profitLossPercent: number;
}

export interface Portfolio {
  id: string;
  name: string;
  description?: string;
  type: 'TRADING' | 'INVESTMENT' | 'SIMULATION' | 'RETIREMENT' | 'EDUCATION' | 'EMERGENCY_FUND';
  status: 'ACTIVE' | 'ARCHIVED' | 'CLOSED' | 'FROZEN';
  totalValue: number;
  targetValue?: number;
  targetDate?: Date;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'AGGRESSIVE';
  rebalanceFrequency: 'MANUAL' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'YEARLY';
  autoRebalance: boolean;
  assets: PortfolioAsset[];
  performance: {
    dailyChange: number;
    dailyChangePercent: number;
    totalReturn: number;
    totalReturnPercent: number;
    volatility: number;
    sharpeRatio: number;
    maxDrawdown: number;
    beta: number;
    alpha: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

interface PortfolioState {
  portfolios: Portfolio[];
  currentPortfolio: Portfolio | null;
  isLoading: boolean;
  error: string | null;
  selectedPortfolioId: string | null;
  performanceHistory: Array<{
    date: Date;
    totalValue: number;
    dailyChange: number;
    dailyChangePercent: number;
  }>;
}

const initialState: PortfolioState = {
  portfolios: [],
  currentPortfolio: null,
  isLoading: false,
  error: null,
  selectedPortfolioId: null,
  performanceHistory: []
};

// Async thunks
export const fetchPortfolios = createAsyncThunk(
  'portfolio/fetchPortfolios',
  async (_, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://localhost:3000/api/portfolios', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch portfolios');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchPortfolio = createAsyncThunk(
  'portfolio/fetchPortfolio',
  async (portfolioId: string, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:3000/api/portfolios/${portfolioId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch portfolio');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const createPortfolio = createAsyncThunk(
  'portfolio/createPortfolio',
  async (portfolioData: {
    name: string;
    description?: string;
    type: Portfolio['type'];
    riskLevel: Portfolio['riskLevel'];
    targetValue?: number;
    targetDate?: Date;
    rebalanceFrequency: Portfolio['rebalanceFrequency'];
    autoRebalance: boolean;
  }, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://localhost:3000/api/portfolios', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(portfolioData),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to create portfolio');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const updatePortfolio = createAsyncThunk(
  'portfolio/updatePortfolio',
  async ({ portfolioId, updates }: { 
    portfolioId: string; 
    updates: Partial<Portfolio> 
  }, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:3000/api/portfolios/${portfolioId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to update portfolio');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const deletePortfolio = createAsyncThunk(
  'portfolio/deletePortfolio',
  async (portfolioId: string, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:3000/api/portfolios/${portfolioId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete portfolio');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchPortfolioPerformance = createAsyncThunk(
  'portfolio/fetchPortfolioPerformance',
  async (portfolioId: string, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:3000/api/portfolios/${portfolioId}/performance`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch performance');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

const portfolioSlice = createSlice({
  name: 'portfolio',
  initialState,
  reducers: {
    setSelectedPortfolio: (state, action: PayloadAction<string | null>) => {
      state.selectedPortfolioId = action.payload;
    },
    setCurrentPortfolio: (state, action: PayloadAction<Portfolio | null>) => {
      state.currentPortfolio = action.payload;
    },
    updatePortfolioAsset: (state, action: PayloadAction<{
      portfolioId: string;
      asset: Partial<PortfolioAsset>;
    }>) => {
      const portfolio = state.portfolios.find(p => p.id === action.payload.portfolioId);
      if (portfolio) {
        const assetIndex = portfolio.assets.findIndex(a => a.assetId === action.payload.asset.assetId);
        if (assetIndex !== -1) {
          portfolio.assets[assetIndex] = { ...portfolio.assets[assetIndex], ...action.payload.asset };
        }
      }
    },
    addPortfolioAsset: (state, action: PayloadAction<{
      portfolioId: string;
      asset: PortfolioAsset;
    }>) => {
      const portfolio = state.portfolios.find(p => p.id === action.payload.portfolioId);
      if (portfolio) {
        portfolio.assets.push(action.payload.asset);
      }
    },
    removePortfolioAsset: (state, action: PayloadAction<{
      portfolioId: string;
      assetId: string;
    }>) => {
      const portfolio = state.portfolios.find(p => p.id === action.payload.portfolioId);
      if (portfolio) {
        portfolio.assets = portfolio.assets.filter(a => a.assetId !== action.payload.assetId);
      }
    },
    updatePortfolioValue: (state, action: PayloadAction<{
      portfolioId: string;
      totalValue: number;
      dailyChange: number;
      dailyChangePercent: number;
    }>) => {
      const portfolio = state.portfolios.find(p => p.id === action.payload.portfolioId);
      if (portfolio) {
        portfolio.totalValue = action.payload.totalValue;
        portfolio.performance.dailyChange = action.payload.dailyChange;
        portfolio.performance.dailyChangePercent = action.payload.dailyChangePercent;
      }
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch portfolios
      .addCase(fetchPortfolios.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchPortfolios.fulfilled, (state, action) => {
        state.isLoading = false;
        state.portfolios = action.payload;
      })
      .addCase(fetchPortfolios.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Fetch single portfolio
      .addCase(fetchPortfolio.fulfilled, (state, action) => {
        state.currentPortfolio = action.payload;
        const index = state.portfolios.findIndex(p => p.id === action.payload.id);
        if (index !== -1) {
          state.portfolios[index] = action.payload;
        } else {
          state.portfolios.push(action.payload);
        }
      })
      .addCase(fetchPortfolio.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Create portfolio
      .addCase(createPortfolio.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createPortfolio.fulfilled, (state, action) => {
        state.isLoading = false;
        state.portfolios.push(action.payload);
      })
      .addCase(createPortfolio.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Update portfolio
      .addCase(updatePortfolio.fulfilled, (state, action) => {
        const index = state.portfolios.findIndex(p => p.id === action.payload.id);
        if (index !== -1) {
          state.portfolios[index] = action.payload;
        }
        if (state.currentPortfolio?.id === action.payload.id) {
          state.currentPortfolio = action.payload;
        }
      })
      .addCase(updatePortfolio.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Delete portfolio
      .addCase(deletePortfolio.fulfilled, (state, action) => {
        state.portfolios = state.portfolios.filter(p => p.id !== action.payload.id);
        if (state.currentPortfolio?.id === action.payload.id) {
          state.currentPortfolio = null;
        }
        if (state.selectedPortfolioId === action.payload.id) {
          state.selectedPortfolioId = null;
        }
      })
      .addCase(deletePortfolio.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Fetch performance
      .addCase(fetchPortfolioPerformance.fulfilled, (state, action) => {
        state.performanceHistory = action.payload;
      })
      .addCase(fetchPortfolioPerformance.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const {
  setSelectedPortfolio,
  setCurrentPortfolio,
  updatePortfolioAsset,
  addPortfolioAsset,
  removePortfolioAsset,
  updatePortfolioValue,
  clearError,
} = portfolioSlice.actions;

export default portfolioSlice.reducer;