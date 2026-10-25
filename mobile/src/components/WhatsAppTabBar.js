import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { THEME } from '../constants/theme';

const TABS = [
  { name: 'ExploreTab', label: 'Discover', icon: '✦', activeIcon: '★' },
  { name: 'WalletTab', label: 'My Tickets', icon: '🎟️', activeIcon: '🎟️' },
  { name: 'ScannerTab', label: 'Door Gate', icon: '⊡', activeIcon: '⊞' },
  { name: 'ShopTab', label: 'Merch', icon: '🛍️', activeIcon: '🛍️' },
];

export default function WhatsAppTabBar({ state, descriptors, navigation }) {
  const triggerHaptic = () => {
    try {
      Haptics.selectionAsync();
    } catch (_) {}
  };

  const renderContent = () => (
    <View style={styles.tabRow}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;
        const tabInfo = TABS.find((t) => t.name === route.name) || {
          label: route.name,
          icon: '•',
          activeIcon: '•',
        };

        const onPress = () => {
          triggerHaptic();
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <TouchableOpacity
            key={route.key}
            style={styles.tabItem}
            activeOpacity={0.7}
            onPress={onPress}
          >
            <View style={styles.iconContainer}>
              <Text
                style={[
                  styles.tabIcon,
                  isFocused ? styles.tabIconFocused : styles.tabIconMuted,
                ]}
              >
                {isFocused ? tabInfo.activeIcon : tabInfo.icon}
              </Text>
            </View>

            <Text
              style={[
                styles.tabLabel,
                isFocused ? styles.tabLabelFocused : styles.tabLabelMuted,
              ]}
            >
              {tabInfo.label}
            </Text>

            {/* Apple Micro Active Pill */}
            {isFocused && <View style={styles.activeDot} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );

  if (Platform.OS === 'ios') {
    return (
      <View style={styles.container}>
        <BlurView intensity={85} tint="dark" style={styles.blurContainer}>
          {renderContent()}
        </BlurView>
      </View>
    );
  }

  // Android translucent acrylic style
  return (
    <View style={[styles.container, styles.androidContainer]}>
      {renderContent()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 0.5,
    borderTopColor: 'rgba(255, 255, 255, 0.14)',
  },
  blurContainer: {
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
    paddingTop: 10,
    backgroundColor: 'rgba(12, 13, 16, 0.72)',
  },
  androidContainer: {
    backgroundColor: 'rgba(12, 13, 16, 0.94)',
    paddingBottom: 12,
    paddingTop: 8,
  },
  tabRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  iconContainer: {
    width: 32,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIcon: {
    fontSize: 20,
  },
  tabIconFocused: {
    color: THEME.colors.primary,
    transform: [{ scale: 1.08 }],
  },
  tabIconMuted: {
    color: '#8e8e93',
    opacity: 0.8,
  },
  tabLabel: {
    fontSize: 10,
    letterSpacing: -0.24,
    fontWeight: '600',
    marginTop: 2,
  },
  tabLabelFocused: {
    color: '#ffffff',
    fontWeight: '700',
  },
  tabLabelMuted: {
    color: '#8e8e93',
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: THEME.colors.primary,
    marginTop: 3,
  },
});
