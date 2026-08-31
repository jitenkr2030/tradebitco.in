import React, { createContext, useContext, useEffect, useRef, ReactNode } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import io, { Socket } from 'socket.io-client';

import { RootState } from '../store/store';
import {
  updateMarketData,
  updateOrderBook,
  updateConnectionStatus,
  updateRealTimePrice,
} from '../store/slices/tradingSlice';
import {
  updateNotificationPreferences,
} from '../store/slices/notificationSlice';

interface WebSocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  reconnect: () => void;
  subscribe: (channel: string, data?: any) => void;
  unsubscribe: (channel: string) => void;
  emit: (event: string, data: any) => void;
}

const WebSocketContext = createContext<WebSocketContextType | undefined>(undefined);

interface WebSocketProviderProps {
  children: ReactNode;
}

export function WebSocketProvider({ children }: WebSocketProviderProps) {
  const dispatch = useDispatch();
  const socketRef = useRef<Socket | null>(null);
  const { token } = useSelector((state: RootState) => state.auth);
  const { selectedExchange, selectedPair } = useSelector((state: RootState) => state.trading);

  // Initialize WebSocket connection
  useEffect(() => {
    if (token) {
      connectWebSocket();
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [token]);

  const connectWebSocket = () => {
    try {
      const socket = io('ws://localhost:3000', {
        auth: {
          token,
        },
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });

      socketRef.current = socket;

      // Connection event handlers
      socket.on('connect', () => {
        console.log('WebSocket connected');
        dispatch(updateConnectionStatus('CONNECTED'));
        
        // Subscribe to initial data
        subscribeToInitialData();
      });

      socket.on('disconnect', () => {
        console.log('WebSocket disconnected');
        dispatch(updateConnectionStatus('DISCONNECTED'));
      });

      socket.on('reconnect', () => {
        console.log('WebSocket reconnected');
        dispatch(updateConnectionStatus('CONNECTED'));
        subscribeToInitialData();
      });

      socket.on('reconnect_attempt', () => {
        dispatch(updateConnectionStatus('RECONNECTING'));
      });

      socket.on('connect_error', (error) => {
        console.error('WebSocket connection error:', error);
        dispatch(updateConnectionStatus('DISCONNECTED'));
      });

      // Market data event handlers
      socket.on('market_data', (data) => {
        dispatch(updateMarketData(data));
        dispatch(updateRealTimePrice({ symbol: data.symbol, price: data.price }));
      });

      socket.on('order_book', (data) => {
        dispatch(updateOrderBook(data));
      });

      socket.on('trade_executed', (data) => {
        // Handle trade execution notifications
        console.log('Trade executed:', data);
      });

      socket.on('order_update', (data) => {
        // Handle order status updates
        console.log('Order update:', data);
      });

      socket.on('price_alert', (data) => {
        // Handle price alert notifications
        console.log('Price alert:', data);
      });

      socket.on('bot_status', (data) => {
        // Handle bot status updates
        console.log('Bot status:', data);
      });

      socket.on('system_notification', (data) => {
        // Handle system notifications
        console.log('System notification:', data);
      });

      socket.on('news_update', (data) => {
        // Handle news updates
        console.log('News update:', data);
      });

      socket.on('error', (error) => {
        console.error('WebSocket error:', error);
      });

    } catch (error) {
      console.error('Failed to connect WebSocket:', error);
      dispatch(updateConnectionStatus('DISCONNECTED'));
    }
  };

  const subscribeToInitialData = () => {
    if (!socketRef.current) return;

    // Subscribe to current market data
    socketRef.current.emit('subscribe', {
      channel: 'market_data',
      symbols: [`${selectedPair}_${selectedExchange}`],
    });

    // Subscribe to order book
    socketRef.current.emit('subscribe', {
      channel: 'order_book',
      symbol: `${selectedPair}_${selectedExchange}`,
    });

    // Subscribe to user-specific notifications
    socketRef.current.emit('subscribe', {
      channel: 'user_notifications',
    });

    // Subscribe to bot updates
    socketRef.current.emit('subscribe', {
      channel: 'bot_updates',
    });
  };

  const reconnect = () => {
    if (socketRef.current) {
      socketRef.current.disconnect();
    }
    connectWebSocket();
  };

  const subscribe = (channel: string, data?: any) => {
    if (!socketRef.current) return;

    socketRef.current.emit('subscribe', {
      channel,
      ...data,
    });
  };

  const unsubscribe = (channel: string) => {
    if (!socketRef.current) return;

    socketRef.current.emit('unsubscribe', {
      channel,
    });
  };

  const emit = (event: string, data: any) => {
    if (!socketRef.current) return;

    socketRef.current.emit(event, data);
  };

  const isConnected = socketRef.current?.connected || false;

  const contextValue: WebSocketContextType = {
    socket: socketRef.current,
    isConnected,
    reconnect,
    subscribe,
    unsubscribe,
    emit,
  };

  return (
    <WebSocketContext.Provider value={contextValue}>
      {children}
    </WebSocketContext.Provider>
  );
}

export function useWebSocket() {
  const context = useContext(WebSocketContext);
  if (context === undefined) {
    throw new Error('useWebSocket must be used within a WebSocketProvider');
  }
  return context;
}