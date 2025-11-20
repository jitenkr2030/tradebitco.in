import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';

// Screens
import TradingDashboard from '../screens/TradingDashboard';
import MarketScreen from '../screens/MarketScreen';
import OrderScreen from '../screens/OrderScreen';
import PortfolioScreen from '../screens/PortfolioScreen';
import BotsScreen from '../screens/BotsScreen';
import BotDetailScreen from '../screens/BotDetailScreen';
import CreateBotScreen from '../screens/CreateBotScreen';
import NewsScreen from '../screens/NewsScreen';
import EconomicCalendarScreen from '../screens/EconomicCalendarScreen';

const Stack = createStackNavigator();

export default function TradingNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: '#1a1a2e',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
        cardStyle: {
          backgroundColor: '#16213e',
        },
      }}
      initialRouteName="TradingDashboard"
    >
      <Stack.Screen 
        name="TradingDashboard" 
        component={TradingDashboard} 
        options={{ headerShown: false }}
      />
      <Stack.Screen 
        name="Market" 
        component={MarketScreen} 
        options={{ title: 'Markets' }}
      />
      <Stack.Screen 
        name="Order" 
        component={OrderScreen} 
        options={{ 
          title: 'Place Order',
          headerShown: false,
          presentation: 'modal'
        }}
      />
      <Stack.Screen 
        name="Portfolio" 
        component={PortfolioScreen} 
        options={{ title: 'Portfolio' }}
      />
      <Stack.Screen 
        name="Bots" 
        component={BotsScreen} 
        options={{ title: 'Trading Bots' }}
      />
      <Stack.Screen 
        name="BotDetail" 
        component={BotDetailScreen} 
        options={{ title: 'Bot Details' }}
      />
      <Stack.Screen 
        name="CreateBot" 
        component={CreateBotScreen} 
        options={{ 
          title: 'Create Bot',
          presentation: 'modal'
        }}
      />
      <Stack.Screen 
        name="News" 
        component={NewsScreen} 
        options={{ title: 'Market News' }}
      />
      <Stack.Screen 
        name="EconomicCalendar" 
        component={EconomicCalendarScreen} 
        options={{ title: 'Economic Calendar' }}
      />
    </Stack.Navigator>
  );
}