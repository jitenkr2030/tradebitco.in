import { createSlice, PayloadAction } from '@reduxjs/toolkit';

type Theme = 'light' | 'dark' | 'system';
type Currency = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'BTC' | 'ETH';
type Language = 'en' | 'es' | 'fr' | 'de' | 'zh' | 'ja';

interface UIState {
  // Theme and appearance
  theme: Theme;
  isDarkMode: boolean;
  
  // Navigation
  currentScreen: string;
  previousScreen: string;
  isNavigationLocked: boolean;
  
  // Modals and overlays
  activeModal: string | null;
  isBottomSheetOpen: boolean;
  isLoading: boolean;
  loadingMessage: string | null;
  
  // Trading interface
  selectedExchange: string;
  selectedPair: string;
  selectedTimeframe: '1m' | '5m' | '15m' | '1h' | '4h' | '1d' | '1w' | '1M';
  chartType: 'candlestick' | 'line' | 'area' | 'volume';
  showOrderBook: boolean;
  showRecentTrades: boolean;
  showIndicators: boolean;
  
  // Layout preferences
  orientation: 'portrait' | 'landscape';
  screenSize: 'small' | 'medium' | 'large';
  isTablet: boolean;
  
  // User preferences
  currency: Currency;
  language: Language;
  numberFormat: 'decimal' | 'scientific' | 'engineering' | 'compact';
  dateFormat: 'short' | 'medium' | 'long' | 'relative';
  
  // Notifications
  showNotifications: boolean;
  notificationPosition: 'top' | 'bottom' | 'center';
  
  // Security
  showSensitiveData: boolean;
  hideBalances: boolean;
  
  // Analytics and tracking
  analyticsEnabled: boolean;
  crashReportingEnabled: boolean;
  
  // Experimental features
  enableAdvancedCharts: boolean;
  enableRealtimeUpdates: boolean;
  enableVoiceCommands: boolean;
  
  // Accessibility
  reduceMotion: boolean;
  highContrast: boolean;
  fontSize: 'small' | 'medium' | 'large' | 'extra-large';
  voiceOverEnabled: boolean;
  
  // Performance
  enableAnimations: boolean;
  lowPowerMode: boolean;
  cacheEnabled: boolean;
  offlineMode: boolean;
}

const initialState: UIState = {
  // Theme and appearance
  theme: 'system',
  isDarkMode: false,
  
  // Navigation
  currentScreen: 'Home',
  previousScreen: null as any,
  isNavigationLocked: false,
  
  // Modals and overlays
  activeModal: null,
  isBottomSheetOpen: false,
  isLoading: false,
  loadingMessage: null,
  
  // Trading interface
  selectedExchange: 'binance',
  selectedPair: 'BTC/USDT',
  selectedTimeframe: '1h',
  chartType: 'candlestick',
  showOrderBook: true,
  showRecentTrades: true,
  showIndicators: false,
  
  // Layout preferences
  orientation: 'portrait',
  screenSize: 'medium',
  isTablet: false,
  
  // User preferences
  currency: 'USD',
  language: 'en',
  numberFormat: 'decimal',
  dateFormat: 'short',
  
  // Notifications
  showNotifications: true,
  notificationPosition: 'top',
  
  // Security
  showSensitiveData: false,
  hideBalances: false,
  
  // Analytics and tracking
  analyticsEnabled: true,
  crashReportingEnabled: true,
  
  // Experimental features
  enableAdvancedCharts: false,
  enableRealtimeUpdates: true,
  enableVoiceCommands: false,
  
  // Accessibility
  reduceMotion: false,
  highContrast: false,
  fontSize: 'medium',
  voiceOverEnabled: false,
  
  // Performance
  enableAnimations: true,
  lowPowerMode: false,
  cacheEnabled: true,
  offlineMode: false,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    // Theme management
    setTheme: (state, action: PayloadAction<Theme>) => {
      state.theme = action.payload;
    },
    setIsDarkMode: (state, action: PayloadAction<boolean>) => {
      state.isDarkMode = action.payload;
    },
    
    // Navigation
    setCurrentScreen: (state, action: PayloadAction<string>) => {
      state.previousScreen = state.currentScreen;
      state.currentScreen = action.payload;
    },
    setIsNavigationLocked: (state, action: PayloadAction<boolean>) => {
      state.isNavigationLocked = action.payload;
    },
    
    // Modals and overlays
    setActiveModal: (state, action: PayloadAction<string | null>) => {
      state.activeModal = action.payload;
    },
    setIsBottomSheetOpen: (state, action: PayloadAction<boolean>) => {
      state.isBottomSheetOpen = action.payload;
    },
    setLoading: (state, action: PayloadAction<{ isLoading: boolean; message?: string }>) => {
      state.isLoading = action.payload.isLoading;
      state.loadingMessage = action.payload.message || null;
    },
    
    // Trading interface preferences
    setSelectedExchange: (state, action: PayloadAction<string>) => {
      state.selectedExchange = action.payload;
    },
    setSelectedPair: (state, action: PayloadAction<string>) => {
      state.selectedPair = action.payload;
    },
    setSelectedTimeframe: (state, action: PayloadAction<UIState['selectedTimeframe']>) => {
      state.selectedTimeframe = action.payload;
    },
    setChartType: (state, action: PayloadAction<UIState['chartType']>) => {
      state.chartType = action.payload;
    },
    toggleOrderBook: (state) => {
      state.showOrderBook = !state.showOrderBook;
    },
    toggleRecentTrades: (state) => {
      state.showRecentTrades = !state.showRecentTrades;
    },
    toggleIndicators: (state) => {
      state.showIndicators = !state.showIndicators;
    },
    
    // Layout preferences
    setOrientation: (state, action: PayloadAction<'portrait' | 'landscape'>) => {
      state.orientation = action.payload;
    },
    setScreenSize: (state, action: PayloadAction<'small' | 'medium' | 'large'>) => {
      state.screenSize = action.payload;
    },
    setIsTablet: (state, action: PayloadAction<boolean>) => {
      state.isTablet = action.payload;
    },
    
    // User preferences
    setCurrency: (state, action: PayloadAction<Currency>) => {
      state.currency = action.payload;
    },
    setLanguage: (state, action: PayloadAction<Language>) => {
      state.language = action.payload;
    },
    setNumberFormat: (state, action: PayloadAction<'decimal' | 'scientific' | 'engineering' | 'compact'>) => {
      state.numberFormat = action.payload;
    },
    setDateFormat: (state, action: PayloadAction<'short' | 'medium' | 'long' | 'relative'>) => {
      state.dateFormat = action.payload;
    },
    
    // Notifications
    setShowNotifications: (state, action: PayloadAction<boolean>) => {
      state.showNotifications = action.payload;
    },
    setNotificationPosition: (state, action: PayloadAction<'top' | 'bottom' | 'center'>) => {
      state.notificationPosition = action.payload;
    },
    
    // Security
    setShowSensitiveData: (state, action: PayloadAction<boolean>) => {
      state.showSensitiveData = action.payload;
    },
    setHideBalances: (state, action: PayloadAction<boolean>) => {
      state.hideBalances = action.payload;
    },
    
    // Analytics
    setAnalyticsEnabled: (state, action: PayloadAction<boolean>) => {
      state.analyticsEnabled = action.payload;
    },
    setCrashReportingEnabled: (state, action: PayloadAction<boolean>) => {
      state.crashReportingEnabled = action.payload;
    },
    
    // Experimental features
    setEnableAdvancedCharts: (state, action: PayloadAction<boolean>) => {
      state.enableAdvancedCharts = action.payload;
    },
    setEnableRealtimeUpdates: (state, action: PayloadAction<boolean>) => {
      state.enableRealtimeUpdates = action.payload;
    },
    setEnableVoiceCommands: (state, action: PayloadAction<boolean>) => {
      state.enableVoiceCommands = action.payload;
    },
    
    // Accessibility
    setReduceMotion: (state, action: PayloadAction<boolean>) => {
      state.reduceMotion = action.payload;
    },
    setHighContrast: (state, action: PayloadAction<boolean>) => {
      state.highContrast = action.payload;
    },
    setFontSize: (state, action: PayloadAction<'small' | 'medium' | 'large' | 'extra-large'>) => {
      state.fontSize = action.payload;
    },
    setVoiceOverEnabled: (state, action: PayloadAction<boolean>) => {
      state.voiceOverEnabled = action.payload;
    },
    
    // Performance
    setEnableAnimations: (state, action: PayloadAction<boolean>) => {
      state.enableAnimations = action.payload;
    },
    setLowPowerMode: (state, action: PayloadAction<boolean>) => {
      state.lowPowerMode = action.payload;
    },
    setCacheEnabled: (state, action: PayloadAction<boolean>) => {
      state.cacheEnabled = action.payload;
    },
    setOfflineMode: (state, action: PayloadAction<boolean>) => {
      state.offlineMode = action.payload;
    },
    
    // Utility actions
    resetToDefaults: () => initialState,
    
    // Batch updates
    updatePreferences: (state, action: PayloadAction<Partial<UIState>>) => {
      return { ...state, ...action.payload };
    },
  },
});

export const {
  // Theme management
  setTheme,
  setIsDarkMode,
  
  // Navigation
  setCurrentScreen,
  setIsNavigationLocked,
  
  // Modals and overlays
  setActiveModal,
  setIsBottomSheetOpen,
  setLoading,
  
  // Trading interface
  setSelectedExchange,
  setSelectedPair,
  setSelectedTimeframe,
  setChartType,
  toggleOrderBook,
  toggleRecentTrades,
  toggleIndicators,
  
  // Layout
  setOrientation,
  setScreenSize,
  setIsTablet,
  
  // User preferences
  setCurrency,
  setLanguage,
  setNumberFormat,
  setDateFormat,
  
  // Notifications
  setShowNotifications,
  setNotificationPosition,
  
  // Security
  setShowSensitiveData,
  setHideBalances,
  
  // Analytics
  setAnalyticsEnabled,
  setCrashReportingEnabled,
  
  // Experimental features
  setEnableAdvancedCharts,
  setEnableRealtimeUpdates,
  setEnableVoiceCommands,
  
  // Accessibility
  setReduceMotion,
  setHighContrast,
  setFontSize,
  setVoiceOverEnabled,
  
  // Performance
  setEnableAnimations,
  setLowPowerMode,
  setCacheEnabled,
  setOfflineMode,
  
  // Utility
  resetToDefaults,
  updatePreferences,
} = uiSlice.actions;

export default uiSlice.reducer;