import React, { createContext, useContext, useEffect, ReactNode } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';

import { RootState } from '../store/store';
import {
  loginUser,
  registerUser,
  logoutUser,
  loadUserProfile,
  setBiometricEnabled,
  clearError,
} from '../store/slices/authSlice';

interface AuthContextType {
  user: any | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  biometricEnabled: boolean;
  isOnline: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (userData: any) => Promise<void>;
  logout: () => Promise<void>;
  enableBiometric: () => Promise<boolean>;
  authenticateWithBiometric: () => Promise<boolean>;
  clearError: () => void;
  refreshUserProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const dispatch = useDispatch();
  const {
    user,
    isAuthenticated,
    isLoading,
    error,
    biometricEnabled,
    isOnline,
    token,
    refreshToken,
  } = useSelector((state: RootState) => state.auth);

  // Initialize authentication state
  useEffect(() => {
    initializeAuth();
  }, []);

  // Save tokens to secure storage
  useEffect(() => {
    if (token) {
      SecureStore.setItemAsync('access_token', token);
    } else {
      SecureStore.deleteItemAsync('access_token');
    }
  }, [token]);

  useEffect(() => {
    if (refreshToken) {
      SecureStore.setItemAsync('refresh_token', refreshToken);
    } else {
      SecureStore.deleteItemAsync('refresh_token');
    }
  }, [refreshToken]);

  const initializeAuth = async () => {
    try {
      const savedToken = await SecureStore.getItemAsync('access_token');
      const savedRefreshToken = await SecureStore.getItemAsync('refresh_token');
      const biometricEnabled = await SecureStore.getItemAsync('biometric_enabled');
      
      if (savedToken && savedRefreshToken) {
        // Restore authentication state
        dispatch(loadUserProfile());
      }
      
      if (biometricEnabled === 'true') {
        dispatch(setBiometricEnabled(true));
      }
    } catch (error) {
      console.error('Failed to initialize auth:', error);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      await dispatch(loginUser({ email, password })).unwrap();
      dispatch(clearError());
    } catch (error: any) {
      throw new Error(error);
    }
  };

  const register = async (userData: {
    email: string;
    password: string;
    name: string;
    role: 'TRADER' | 'INVESTOR';
  }) => {
    try {
      await dispatch(registerUser(userData)).unwrap();
      dispatch(clearError());
    } catch (error: any) {
      throw new Error(error);
    }
  };

  const logout = async () => {
    try {
      await dispatch(logoutUser()).unwrap();
      await SecureStore.deleteItemAsync('access_token');
      await SecureStore.deleteItemAsync('refresh_token');
      await SecureStore.deleteItemAsync('biometric_enabled');
      dispatch(setBiometricEnabled(false));
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const enableBiometric = async (): Promise<boolean> => {
    try {
      // Check if biometric authentication is available
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      
      if (!hasHardware || !isEnrolled) {
        return false;
      }

      // Store biometric preference
      await SecureStore.setItemAsync('biometric_enabled', 'true');
      dispatch(setBiometricEnabled(true));
      
      return true;
    } catch (error) {
      console.error('Failed to enable biometric:', error);
      return false;
    }
  };

  const authenticateWithBiometric = async (): Promise<boolean> => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to access TradeBitcoin',
        fallbackLabel: 'Use passcode instead',
        disableDeviceFallback: false,
      });

      if (result.success) {
        return true;
      } else {
        throw new Error(result.error || 'Biometric authentication failed');
      }
    } catch (error) {
      console.error('Biometric authentication error:', error);
      return false;
    }
  };

  const refreshUserProfile = async () => {
    try {
      await dispatch(loadUserProfile()).unwrap();
    } catch (error) {
      console.error('Failed to refresh user profile:', error);
    }
  };

  const contextValue: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    error,
    biometricEnabled,
    isOnline,
    login,
    register,
    logout,
    enableBiometric,
    authenticateWithBiometric,
    clearError: () => dispatch(clearError()),
    refreshUserProfile,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}