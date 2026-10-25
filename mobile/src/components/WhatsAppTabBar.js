import React, { useRef, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Animated } from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import Svg, { Path, Circle, Rect } from 'react-native-svg';

const TABS = [
  { name: 'ExploreTab', label: 'Discover' },
  { name: 'WalletTab', label: 'Tickets' },
  { name: 'ScannerTab', label: 'Scanner' },
  { name: 'ShopTab', label: 'Merch' },
];

function TabIcon({ name, isFocused }) {
  // Pure monochrome Apple liquid glass palette - NO PURPLE
  const color = isFocused ? '#ffffff' : 'rgba(255, 255, 255, 0.45)';
  const size = 21;

  switch (name) {
    case 'ExploreTab':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Circle cx="12" cy="12" r="9.5" stroke={color} strokeWidth="1.8" />
          <Path
            d="M16 8l-2 5.5-5.5 2 2-5.5L16 8z"
            fill={isFocused ? '#ffffff' : 'none'}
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
            fill={isFocused ? 'rgba(255, 255, 255, 0.15)' : 'none'}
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
          <Rect
            x="9"
            y="9"
            width="6"
            height="6"
            rx="1.5"
            stroke={color}
            strokeWidth="1.5"
            fill={isFocused ? '#ffffff' : 'none'}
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
            fill={isFocused ? 'rgba(255, 255, 255, 0.15)' : 'none'}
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
  const [rowWidth, setRowWidth] = useState(0);

  // Animated sliding position
  const slideAnim = useRef(new Animated.Value(state.index)).current;
  // Bubbly liquid stretch scale
  const bubbleScaleX = useRef(new Animated.Value(1)).current;
  const bubbleScaleY = useRef(new Animated.Value(1)).current;
  // Icon pop scale
  const iconScales = useRef(TABS.map(() => new Animated.Value(1))).current;

  useEffect(() => {
    // 1. Organic bubbly squash-and-stretch during slide
    Animated.parallel([
      Animated.sequence([
        Animated.timing(bubbleScaleX, { toValue: 1.12, duration: 90, useNativeDriver: true }),
        Animated.spring(bubbleScaleX, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(bubbleScaleY, { toValue: 0.9, duration: 90, useNativeDriver: true }),
        Animated.spring(bubbleScaleY, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }),
      ]),
      // 2. Smooth spring slide across tabs
      Animated.spring(slideAnim, {
        toValue: state.index,
        friction: 6,
        tension: 65,
        useNativeDriver: true,
      }),
      // 3. Pop bounce for newly selected icon
      Animated.sequence([
        Animated.timing(iconScales[state.index], { toValue: 1.25, duration: 110, useNativeDriver: true }),
        Animated.spring(iconScales[state.index], { toValue: 1, friction: 4, tension: 90, useNativeDriver: true }),
      ]),
    ]).start();
  }, [state.index]);

  const triggerHaptic = () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (_) {}
  };

  const tabCount = state.routes.length;
  const itemWidth = rowWidth > 0 ? (rowWidth - 12) / tabCount : 0;

  const renderContent = () => (
    <View
      style={styles.tabRow}
      onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}
    >
      {/* Liquid Glass Frosted Sliding Bubble (No Purple - Pure Apple Glass) */}
      {itemWidth > 0 && (
        <Animated.View
          style={[
            styles.liquidGlassBubble,
            {
              width: itemWidth - 6,
              transform: [
                {
                  translateX: slideAnim.interpolate({
                    inputRange: [0, 1, 2, 3],
                    outputRange: [
                      6,
                      6 + itemWidth,
                      6 + itemWidth * 2,
                      6 + itemWidth * 3,
                    ],
                  }),
                },
                { scaleX: bubbleScaleX },
                { scaleY: bubbleScaleY },
              ],
            },
          ]}
        />
      )}

      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const tabInfo = TABS.find((t) => t.name === route.name) || { label: route.name };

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
            activeOpacity={0.75}
            onPress={onPress}
          >
            <Animated.View
              style={[
                styles.iconContainer,
                { transform: [{ scale: iconScales[index] }] },
              ]}
            >
              <TabIcon name={route.name} isFocused={isFocused} />
            </Animated.View>
            <Text
              style={[
                styles.tabLabel,
                isFocused ? styles.tabLabelActive : styles.tabLabelMuted,
              ]}
            >
              {tabInfo.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <View style={styles.floatingWrapper}>
      {Platform.OS === 'ios' ? (
        <BlurView
          intensity={95}
          tint="systemUltraThinMaterialDark"
          style={styles.pillContainer}
        >
          {/* Specular top rim refraction highlight */}
          <View style={styles.specularRim} />
          {renderContent()}
        </BlurView>
      ) : (
        <View style={[styles.pillContainer, styles.androidGlass]}>
          <View style={styles.specularRim} />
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
    left: 20,
    right: 20,
    borderRadius: 34,
    // Apple soft deep floating ambient drop shadow
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.55,
    shadowRadius: 24,
    elevation: 18,
  },
  pillContainer: {
    borderRadius: 34,
    overflow: 'hidden',
    borderWidth: 0.8,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    backgroundColor: 'rgba(18, 20, 26, 0.68)',
  },
  specularRim: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  androidGlass: {
    backgroundColor: 'rgba(18, 20, 26, 0.92)',
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingVertical: 7,
    position: 'relative',
  },
  liquidGlassBubble: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    shadowColor: '#ffffff',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    zIndex: 2,
  },
  iconContainer: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 10,
    letterSpacing: -0.15,
    marginTop: 2,
  },
  tabLabelActive: {
    color: '#ffffff',
    fontWeight: '800',
  },
  tabLabelMuted: {
    color: 'rgba(255, 255, 255, 0.42)',
    fontWeight: '600',
  },
});
