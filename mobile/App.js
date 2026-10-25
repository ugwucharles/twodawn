import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { THEME } from './src/constants/theme';
import { AudioProvider } from './src/context/AudioContext';

import SplashScreen from './src/screens/SplashScreen';
import WhatsAppTabBar from './src/components/WhatsAppTabBar';
import ExploreScreen from './src/screens/ExploreScreen';
import EventDetailScreen from './src/screens/EventDetailScreen';
import WalletScreen from './src/screens/WalletScreen';
import ScannerScreen from './src/screens/ScannerScreen';
import ShopScreen from './src/screens/ShopScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <WhatsAppTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="ExploreTab" component={ExploreScreen} />
      <Tab.Screen name="WalletTab" component={WalletScreen} />
      <Tab.Screen name="ScannerTab" component={ScannerScreen} />
      <Tab.Screen name="ShopTab" component={ShopScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [fontsLoaded] = useFonts({
    'Oswald-Bold': require('./assets/fonts/Oswald-Bold.ttf'),
    'RobotoMono-Medium': require('./assets/fonts/RobotoMono-Medium.ttf'),
    'Briston': require('./assets/fonts/Briston-Regular.ttf'),
  });

  return (
    <View style={styles.root}>
      {/* Main app renders underneath the splash so it preloads during the splash */}
      <AudioProvider>
        <NavigationContainer>
          <StatusBar style="light" backgroundColor="#090a0c" />
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: '#090a0c' },
            }}
          >
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen
              name="EventDetail"
              component={EventDetailScreen}
              options={{ presentation: 'card' }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </AudioProvider>

      {/* Splash overlays on top — app is already loaded behind it */}
      {showSplash && (
        <SplashScreen onFinish={() => setShowSplash(false)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#090a0c',
  },
});
