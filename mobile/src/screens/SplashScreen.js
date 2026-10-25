import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { BlurView } from 'expo-blur';
import { THEME } from '../constants/theme';

const { width, height } = Dimensions.get('window');

export default function SplashScreen({ onFinish }) {
  const [secondsLeft, setSecondsLeft] = useState(5);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const videoRef = useRef(null);

  useEffect(() => {
    // 5-second smooth progress bar animation
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 5000,
      useNativeDriver: false,
    }).start();

    // 1-second countdown interval
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinish();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleFinish = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 350,
      useNativeDriver: true,
    }).start(() => {
      if (onFinish) onFinish();
    });
  };

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      {/* 3D Dancing Girl Hero Video Loop (Local offline asset for instant 0ms playback) */}
      <View style={styles.videoContainer}>
        <Video
          ref={videoRef}
          source={require('../../assets/dancer.mp4')}
          style={StyleSheet.absoluteFillObject}
          resizeMode={ResizeMode.COVER}
          shouldPlay
          isLooping
          isMuted
          useNativeControls={false}
        />
        {/* Subtle dark nightclub vignette over video for high contrast text readability */}
        <View style={styles.vignetteOverlay} />
      </View>

      {/* Top Glass Bar with Real Logo (Black '2' + Purple 'DAWN') & Skip Pill */}
      <View style={styles.topBar}>
        <View style={styles.logoPill}>
          <Image
            source={require('../../assets/logo-black2.png')}
            style={styles.realLogo}
            resizeMode="contain"
          />
        </View>

        <TouchableOpacity style={styles.skipPill} onPress={handleFinish} activeOpacity={0.8}>
          <Text style={styles.skipText}>Skip {secondsLeft}s ➔</Text>
        </TouchableOpacity>
      </View>

      {/* Bottom Floating Glass Card with Tagline & Glowing 5s Progress */}
      <View style={styles.bottomCardContainer}>
        <View style={styles.glassCard}>
          <Text style={styles.taglineHeadline}>Buy & Resell Tickets.</Text>
          <Text style={styles.taglineSub}>Party Till DAWN ⚡</Text>
          <Text style={styles.taglineDescription}>
            Nigeria's direct ticket plug for concerts, nightlife & exclusive party experiences.
          </Text>

          {/* Glowing 5-Second Progress Bar */}
          <View style={styles.progressBarTrack}>
            <Animated.View style={[styles.progressBarFill, { width: progressWidth }]} />
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#090a0c',
    zIndex: 9999,
  },
  videoContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#090a0c',
  },
  vignetteOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(9, 10, 12, 0.25)',
  },
  topBar: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 56 : 40,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 10,
  },
  logoPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.6)',
  },
  realLogo: {
    width: 120,
    height: 30,
  },
  skipPill: {
    backgroundColor: 'rgba(20, 21, 26, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  skipText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  bottomCardContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 44 : 28,
    left: 20,
    right: 20,
  },
  glassCard: {
    backgroundColor: 'rgba(18, 19, 24, 0.82)',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 22,
    elevation: 12,
  },
  taglineHeadline: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  taglineSub: {
    color: THEME.colors.primary,
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 6,
  },
  taglineDescription: {
    color: '#a1a1aa',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
  },
  progressBarTrack: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: THEME.colors.primary,
    borderRadius: 2,
  },
});
