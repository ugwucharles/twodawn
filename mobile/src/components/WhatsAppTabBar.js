import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import Svg, { Path, Circle } from 'react-native-svg';
import { THEME } from '../constants/theme';

const TABS = [
  { name: 'ExploreTab', label: 'Discover' },
  { name: 'WalletTab', label: 'Tickets' },
  { name: 'ScannerTab', label: 'Scanner' },
  { name: 'ShopTab', label: 'Merch' },
];

function TabIcon({ name, isFocused }) {
  const color = isFocused ? '#A78BFA' : '#94A3B8';
  const size = 20;

  switch (name) {
    case 'ExploreTab':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Circle cx="12" cy="12" r="9.5" stroke={color} strokeWidth="1.8" />
          <Path
            d="M16 8l-2 5.5-5.5 2 2-5.5L16 8z"
            fill={isFocused ? color : 'none'}
            stroke={color}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </Svg>
      );
    case 'WalletTab':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v2a2 2 0 0 0 0 4v2a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-2a2 2 0 0 0 0-4V8z"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={isFocused ? 'rgba(139, 92, 246, 0.28)' : 'none'}
          />
          <Path d="M9 12h6" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
        </Svg>
      );
    case 'ScannerTab':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M4 8V6a2 2 0 0 1 2-2h2M4 16v2a2 2 0 0 0 2 2h2M20 8V6a2 2 0 0 0-2-2h-2M20 16v2a2 2 0 0 1-2 2h-2"
            stroke={color}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M8 12h8"
            stroke={isFocused ? '#C084FC' : color}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </Svg>
      );
    case 'ShopTab':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M6 3L3 7v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7l-3-4H6z"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={isFocused ? 'rgba(139, 92, 246, 0.28)' : 'none'}
          />
          <Path d="M3 7h18" stroke={color} strokeWidth="1.8" />
          <Path
            d="M16 11a4 4 0 0 1-8 0"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </Svg>
      );
    default:
      return null;
  }
}

export default function WhatsAppTabBar({ state, descriptors, navigation }) {
  const triggerHaptic = () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (_) {}
  };

  const renderContent = () => (
    <View style={styles.tabRow}>
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const tabInfo = TABS.find((t) => t.name === route.name) || {
          label: route.name,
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
            activeOpacity={0.78}
            onPress={onPress}
          >
            {/* WhatsApp iOS Style Active Selector Capsule */}
            <View
              style={[
                styles.selectorPill,
                isFocused && styles.selectorPillActive,
              ]}
            >
              <TabIcon name={route.name} isFocused={isFocused} />
              <Text
                style={[
                  styles.tabLabel,
                  isFocused ? styles.tabLabelActive : styles.tabLabelMuted,
                ]}
              >
                {tabInfo.label}
              </Text>

              {/* Glowing Micro Active Indicator */}
              {isFocused && <View style={styles.activeDot} />}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <View style={styles.floatingWrapper}>
      {Platform.OS === 'ios' ? (
        <BlurView intensity={85} tint="dark" style={styles.pillContainer}>
          {renderContent()}
        </BlurView>
      ) : (
        <View style={[styles.pillContainer, styles.androidContainer]}>
          {renderContent()}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  floatingWrapper: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 24 : 16,
    left: 16,
    right: 16,
    borderRadius: 36,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 14,
  },
  pillContainer: {
    borderRadius: 36,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    backgroundColor: 'rgba(18, 20, 26, 0.76)',
  },
  androidContainer: {
    backgroundColor: 'rgba(18, 20, 26, 0.94)',
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorPill: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 22,
    minWidth: 68,
  },
  selectorPillActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.45)',
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  tabLabel: {
    fontSize: 10.5,
    letterSpacing: -0.2,
    marginTop: 2,
  },
  tabLabelActive: {
    color: '#ffffff',
    fontWeight: '800',
  },
  tabLabelMuted: {
    color: '#94a3b8',
    fontWeight: '600',
    opacity: 0.85,
  },
  activeDot: {
    position: 'absolute',
    bottom: 2,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#a78bfa',
  },
});
