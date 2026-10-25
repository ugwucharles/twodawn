import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { THEME } from '../constants/theme';

export default function GlassCard({ children, style, intensity = 45, tint = 'dark' }) {
  if (Platform.OS === 'ios') {
    return (
      <View style={[styles.outerContainer, style]}>
        <BlurView intensity={intensity} tint={tint} style={styles.blurFill}>
          <View style={styles.innerContent}>{children}</View>
        </BlurView>
      </View>
    );
  }

  // High performance acrylic fallback for Android
  return (
    <View style={[styles.androidAcrylic, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(22, 23, 28, 0.55)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
  },
  blurFill: {
    width: '100%',
    height: '100%',
  },
  innerContent: {
    padding: 16,
  },
  androidAcrylic: {
    borderRadius: 20,
    padding: 16,
    backgroundColor: 'rgba(20, 21, 26, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    elevation: 4,
  },
});
