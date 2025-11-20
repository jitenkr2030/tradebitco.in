import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  RefreshControl,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useSelector, useDispatch } from 'react-redux';

import { RootState } from '../store/store';
import { fetchMarkets, setSelectedPair } from '../store/slices/tradingSlice';
import { fetchPortfolios } from '../store/slices/portfolioSlice';
import { fetchBots } from '../store/slices/botsSlice';
import { fetchMarketData } from '../store/slices/marketSlice';
import { useWebSocket } from '../contexts/WebSocketContext';
import { useNotifications } from '../contexts/NotificationContext';

const { width, height } = Dimensions.get('window');

interface MarketCard {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  trend: 'up' | 'down';
}

export default function TradingDashboard() {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const { isConnected } = useWebSocket();
  const { sendNotification } = useNotifications();

  const { selectedPair, currentMarket } = useSelector((state: RootState) => state.trading);
  const { portfolios, currentPortfolio } = useSelector((state: RootState) => state.portfolio);
  const { bots } = useSelector((state: RootState) => state.bots);
  const { marketData, globalMarketStats } = useSelector((state: RootState) => state.market);

  const [refreshing, setRefreshing] = useState(false);
  const [portfolioValue, setPortfolioValue] = useState(0);
  const [dailyChange, setDailyChange] = useState(0);
  const [dailyChangePercent, setDailyChangePercent] = useState(0);

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    if (portfolios.length > 0) {
      const activePortfolio = portfolios.find(p => p.status === 'ACTIVE');
      if (activePortfolio) {
        setPortfolioValue(activePortfolio.totalValue);
        setDailyChange(activePortfolio.performance.dailyChange);
        setDailyChangePercent(activePortfolio.performance.dailyChangePercent);
      }
    }
  }, [portfolios]);

  const loadDashboardData = async () => {
    try {
      await Promise.all([
        dispatch(fetchMarkets('binance')),
        dispatch(fetchPortfolios()),
        dispatch(fetchBots()),
        dispatch(fetchMarketData({ exchangeId: 'binance' })),
      ]);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const handleTrade = (action: 'buy' | 'sell') => {
    navigation.navigate('Order' as never, { side: action } as never);
  };

  const handleViewMarket = () => {
    navigation.navigate('Market' as never);
  };

  const handleViewPortfolio = () => {
    navigation.navigate('Portfolio' as never);
  };

  const handleViewBots = () => {
    navigation.navigate('Bots' as never);
  };

  const handleCreateBot = () => {
    navigation.navigate('CreateBot' as never);
  };

  // Mock data for demonstration
  const topMarkets: MarketCard[] = [
    {
      symbol: 'BTC/USDT',
      name: 'Bitcoin',
      price: 43250.50,
      change: 1250.30,
      changePercent: 2.98,
      volume: 1250000000,
      trend: 'up',
    },
    {
      symbol: 'ETH/USDT',
      name: 'Ethereum',
      price: 2850.75,
      change: -45.20,
      changePercent: -1.56,
      volume: 890000000,
      trend: 'down',
    },
    {
      symbol: 'BNB/USDT',
      name: 'Binance Coin',
      price: 315.40,
      change: 8.90,
      changePercent: 2.91,
      volume: 156000000,
      trend: 'up',
    },
    {
      symbol: 'ADA/USDT',
      name: 'Cardano',
      price: 0.485,
      change: 0.023,
      changePercent: 4.98,
      volume: 89000000,
      trend: 'up',
    },
  ];

  const runningBots = bots.filter(bot => bot.status === 'RUNNING').length;
  const totalBotProfit = bots.reduce((sum, bot) => sum + bot.performance.totalProfit, 0);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <LinearGradient
        colors={['#0f4c75', '#3282b8']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.greeting}>Good evening!</Text>
            <Text style={styles.portfolioValue}>
              ${portfolioValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
            <Text style={[
              styles.dailyChange,
              { color: dailyChangePercent >= 0 ? '#00FF88' : '#FF6B6B' }
            ]}>
              {dailyChangePercent >= 0 ? '+' : ''}{dailyChangePercent.toFixed(2)}% today
            </Text>
          </View>
          
          <View style={styles.connectionStatus}>
            <View style={[
              styles.statusDot,
              { backgroundColor: isConnected ? '#00FF88' : '#FF6B6B' }
            ]} />
            <Text style={styles.statusText}>
              {isConnected ? 'Live' : 'Offline'}
            </Text>
          </View>
        </View>
      </LinearGradient>

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <TouchableOpacity 
          style={styles.buyButton} 
          onPress={() => handleTrade('buy')}
        >
          <LinearGradient colors={['#00FF88', '#00CC6A']} style={styles.buttonGradient}>
            <Text style={styles.buttonText}>Buy</Text>
          </LinearGradient>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.sellButton} 
          onPress={() => handleTrade('sell')}
        >
          <LinearGradient colors={['#FF6B6B', '#FF4757']} style={styles.buttonGradient}>
            <Text style={styles.buttonText}>Sell</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Market Overview */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Markets</Text>
          <TouchableOpacity onPress={handleViewMarket}>
            <Text style={styles.seeAllText}>See All</Text>
          </TouchableOpacity>
        </View>
        
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.marketScroll}>
          {topMarkets.map((market, index) => (
            <TouchableOpacity key={index} style={styles.marketCard}>
              <LinearGradient
                colors={['rgba(255, 255, 255, 0.1)', 'rgba(255, 255, 255, 0.05)']}
                style={styles.marketCardGradient}
              >
                <Text style={styles.marketSymbol}>{market.symbol}</Text>
                <Text style={styles.marketName}>{market.name}</Text>
                <Text style={styles.marketPrice}>${market.price.toLocaleString()}</Text>
                <View style={styles.marketChange}>
                  <Text style={[
                    styles.changeText,
                    { color: market.trend === 'up' ? '#00FF88' : '#FF6B6B' }
                  ]}>
                    {market.trend === 'up' ? '+' : ''}{market.changePercent.toFixed(2)}%
                  </Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Portfolio Performance */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Portfolio Performance</Text>
          <TouchableOpacity onPress={handleViewPortfolio}>
            <Text style={styles.seeAllText}>View All</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.performanceCard}>
          <LinearGradient
            colors={['rgba(50, 130, 184, 0.2)', 'rgba(15, 76, 117, 0.2)']}
            style={styles.performanceGradient}
          >
            <View style={styles.performanceHeader}>
              <Text style={styles.performanceLabel}>Total Value</Text>
              <Text style={styles.performanceValue}>
                ${portfolioValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Text>
            </View>
            
            <View style={styles.performanceStats}>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Today's P&L</Text>
                <Text style={[
                  styles.statValue,
                  { color: dailyChangePercent >= 0 ? '#00FF88' : '#FF6B6B' }
                ]}>
                  {dailyChangePercent >= 0 ? '+' : ''}${Math.abs(dailyChange).toFixed(2)}
                </Text>
              </View>
              
              <View style={styles.statDivider} />
              
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Portfolio Change</Text>
                <Text style={[
                  styles.statValue,
                  { color: dailyChangePercent >= 0 ? '#00FF88' : '#FF6B6B' }
                ]}>
                  {dailyChangePercent >= 0 ? '+' : ''}{dailyChangePercent.toFixed(2)}%
                </Text>
              </View>
            </View>
          </LinearGradient>
        </View>
      </View>

      {/* Trading Bots */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Trading Bots</Text>
          <TouchableOpacity onPress={handleViewBots}>
            <Text style={styles.seeAllText}>Manage</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.botCard}>
          <LinearGradient
            colors={['rgba(255, 107, 107, 0.2)', 'rgba(255, 71, 87, 0.2)']}
            style={styles.botGradient}
          >
            <View style={styles.botHeader}>
              <Text style={styles.botTitle}>
                {runningBots} Bots Active
              </Text>
              <TouchableOpacity style={styles.createBotButton} onPress={handleCreateBot}>
                <Text style={styles.createBotText}>+ Create</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.botStats}>
              <View style={styles.botStatItem}>
                <Text style={styles.botStatValue}>
                  ${totalBotProfit.toFixed(2)}
                </Text>
                <Text style={styles.botStatLabel}>Total Profit</Text>
              </View>
              
              <View style={styles.botStatDivider} />
              
              <View style={styles.botStatItem}>
                <Text style={styles.botStatValue}>
                  {bots.length}
                </Text>
                <Text style={styles.botStatLabel}>Total Bots</Text>
              </View>
            </View>
          </LinearGradient>
        </View>
      </View>

      {/* Market Statistics */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Market Overview</Text>
        </View>
        
        <View style={styles.statsCard}>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statBoxValue}>
                ${(globalMarketStats.totalMarketCap / 1e12).toFixed(2)}T
              </Text>
              <Text style={styles.statBoxLabel}>Market Cap</Text>
            </View>
            
            <View style={styles.statBox}>
              <Text style={styles.statBoxValue}>
                {globalMarketStats.btcDominance.toFixed(1)}%
              </Text>
              <Text style={styles.statBoxLabel}>BTC Dominance</Text>
            </View>
          </View>
          
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statBoxValue}>
                ${(globalMarketStats.totalVolume24h / 1e9).toFixed(0)}B
              </Text>
              <Text style={styles.statBoxLabel}>24h Volume</Text>
            </View>
            
            <View style={styles.statBox}>
              <Text style={styles.statBoxValue}>
                {globalMarketStats.activeCryptocurrencies.toLocaleString()}
              </Text>
              <Text style={styles.statBoxLabel}>Active Coins</Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#16213e',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 40,
    paddingTop: 60,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  greeting: {
    fontSize: 18,
    color: 'white',
    marginBottom: 8,
  },
  portfolioValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  dailyChange: {
    fontSize: 16,
    fontWeight: '600',
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 30,
  },
  buyButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  sellButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  buttonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  section: {
    marginBottom: 30,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  seeAllText: {
    fontSize: 14,
    color: '#3282b8',
    fontWeight: '600',
  },
  marketScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  marketCard: {
    width: 160,
    marginRight: 12,
  },
  marketCardGradient: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  marketSymbol: {
    fontSize: 14,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  marketName: {
    fontSize: 12,
    color: '#888',
    marginBottom: 8,
  },
  marketPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  marketChange: {
    alignItems: 'flex-start',
  },
  changeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  performanceCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  performanceGradient: {
    padding: 20,
  },
  performanceHeader: {
    marginBottom: 16,
  },
  performanceLabel: {
    fontSize: 14,
    color: '#888',
    marginBottom: 4,
  },
  performanceValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
  },
  performanceStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginHorizontal: 20,
  },
  botCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  botGradient: {
    padding: 20,
  },
  botHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  botTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  createBotButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  createBotText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
  },
  botStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  botStatItem: {
    flex: 1,
  },
  botStatValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  botStatLabel: {
    fontSize: 12,
    color: '#888',
  },
  botStatDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginHorizontal: 20,
  },
  statsCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statBoxValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  statBoxLabel: {
    fontSize: 12,
    color: '#888',
  },
});