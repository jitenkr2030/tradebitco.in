# TradeBitcoin Mobile App

A comprehensive native mobile trading application built with Expo React Native that seamlessly integrates with the existing Next.js trading platform.

## Features

### 🚀 Core Trading Features
- **Real-time Market Data**: Live price feeds and market updates via WebSocket
- **Advanced Order Management**: Support for multiple order types (Market, Limit, Stop, OCO, etc.)
- **Portfolio Tracking**: Real-time portfolio performance and analytics
- **AI Trading Bots**: Create, manage, and monitor automated trading strategies
- **Risk Management**: Built-in risk controls and position sizing

### 📱 Mobile-Specific Features
- **Biometric Authentication**: Face ID / Fingerprint support for secure access
- **Push Notifications**: Real-time alerts for trades, price movements, and market events
- **Offline Mode**: Trade and monitor positions even without internet connection
- **Dark Mode**: Optimized for mobile trading with eye-friendly dark themes
- **Gesture Controls**: Intuitive touch-based trading interface

### 🔒 Security & Privacy
- **Bank-Level Security**: End-to-end encryption and secure storage
- **Local Authentication**: Biometric verification for sensitive operations
- **Secure Token Storage**: Encrypted storage of API keys and tokens
- **Two-Factor Authentication**: Enhanced security for account access

### 📊 Analytics & Insights
- **Real-time Charts**: Interactive price charts with technical indicators
- **Performance Analytics**: Detailed trading performance metrics
- **Market Sentiment**: News integration and market sentiment analysis
- **Economic Calendar**: Important economic events and their market impact

## Technology Stack

- **Framework**: Expo React Native
- **State Management**: Redux Toolkit with RTK Query
- **Navigation**: React Navigation 6
- **UI Components**: Custom components with Linear Gradients
- **Authentication**: NextAuth.js integration with biometric support
- **Real-time Data**: WebSocket integration for live market feeds
- **Push Notifications**: Expo Notifications with FCM integration
- **Storage**: AsyncStorage + SecureStore for sensitive data
- **Charts**: React Native Chart Kit for trading charts
- **Animations**: Reanimated 3 for smooth animations

## Prerequisites

- Node.js (v18 or later)
- Expo CLI (`npm install -g @expo/cli`)
- Expo Go app on your mobile device or simulator
- Android Studio (for Android development)
- Xcode (for iOS development, Mac only)

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd tradebitcoin-mobile
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Update the `.env` file with your backend API endpoints and keys:
   ```env
   API_BASE_URL=http://localhost:3000/api
   WEB_SOCKET_URL=ws://localhost:3000
   EXPO_PUBLIC_API_URL=http://localhost:3000
   ```

4. **Start the development server**
   ```bash
   npx expo start
   ```

5. **Run on device/simulator**
   - **Physical Device**: Scan QR code with Expo Go app
   - **Android Simulator**: Press `a` in terminal
   - **iOS Simulator**: Press `i` in terminal (Mac only)

## Integration with Next.js Backend

### API Integration
The mobile app is designed to work seamlessly with the existing Next.js trading platform:

- **Authentication**: Uses NextAuth.js tokens for user authentication
- **Trading**: Connects to the same order management system
- **Portfolio**: Syncs with portfolio and performance data
- **Bots**: Manages automated trading strategies
- **Market Data**: Consumes real-time market feeds

### WebSocket Connection
Real-time features are powered by WebSocket connections:
- Live price updates
- Order status changes
- Trade execution confirmations
- Bot performance updates
- System notifications

### Security Considerations
- All API calls use secure HTTPS/WSS protocols
- Biometric authentication for sensitive operations
- Encrypted local storage for API keys and tokens
- Token refresh handling for session management

## Project Structure

```
src/
├── components/          # Reusable UI components
├── screens/            # Screen components
│   ├── auth/           # Authentication screens
│   ├── trading/        # Trading-related screens
│   └── ...             # Other screen types
├── navigation/         # Navigation configuration
├── contexts/           # React contexts
├── store/              # Redux store configuration
│   └── slices/         # Redux slices
├── services/           # API and external services
├── utils/              # Utility functions
├── types/              # TypeScript type definitions
└── assets/             # Static assets (images, fonts, etc.)
```

## Key Features Implementation

### Authentication Flow
1. **Welcome Screen**: Brand introduction and call-to-action
2. **Login/Register**: Secure authentication with NextAuth.js
3. **Biometric Setup**: Optional biometric authentication
4. **Main App**: Access to trading features

### Trading Dashboard
- Portfolio overview with real-time P&L
- Quick buy/sell buttons for active trading
- Market overview with top performers
- Trading bot status and controls
- Market statistics and global metrics

### Mobile Optimization
- **Touch-friendly UI**: Large touch targets and gestures
- **Responsive Design**: Adapts to different screen sizes
- **Performance**: Optimized for smooth 60fps animations
- **Battery Efficiency**: Intelligent background processing
- **Offline Support**: Cache critical data for offline access

## Deployment

### Development Build
```bash
# Android
eas build --platform android --profile development

# iOS
eas build --platform ios --profile development
```

### Production Build
```bash
# Android
eas build --platform android --profile production

# iOS
eas build --platform ios --profile production
```

### Expo Application Services (EAS)
Configure EAS in `eas.json` for streamlined building and publishing.

## Configuration Files

### `app.json`
Main Expo configuration with app metadata, permissions, and build settings.

### `eas.json`
EAS Build configuration for different build types (development, preview, production).

### Environment Variables
Set environment-specific variables in `.env` files for different deployment stages.

## Testing

### Unit Tests
```bash
npm run test
```

### E2E Tests
```bash
npm run test:e2e
```

### Manual Testing
Test on real devices for:
- Biometric authentication
- Push notifications
- Offline functionality
- Performance on different devices

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/new-feature`)
3. Commit your changes (`git commit -am 'Add new feature'`)
4. Push to the branch (`git push origin feature/new-feature`)
5. Create a Pull Request

## Troubleshooting

### Common Issues

**Metro bundler issues**
```bash
npm start --reset-cache
```

**Android build issues**
```bash
cd android && ./gradlew clean
```

**iOS build issues**
```bash
cd ios && pod install
```

### Debugging
- Use React Native Debugger for Redux DevTools
- Enable remote debugging for network requests
- Use Flipper for native debugging

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Create an issue on GitHub
- Check the documentation
- Contact the development team

---

**TradeBitcoin Mobile** - Trading at the speed of thought.