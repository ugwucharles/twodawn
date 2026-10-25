import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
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

  return (
    <AudioProvider>
      <NavigationContainer>
        <StatusBar style="light" backgroundColor="#090a0c" />
        {showSplash ? (
          <SplashScreen onFinish={() => setShowSplash(false)} />
        ) : (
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
        )}
      </NavigationContainer>
    </AudioProvider>
  );
}
