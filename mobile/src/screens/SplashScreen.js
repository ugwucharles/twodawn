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
  ScrollView,
} from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { THEME } from '../constants/theme';

const { width, height } = Dimensions.get('window');

// Stepped Contour Lines from web's SteppedContourBackground.jsx
const CONTOUR_PATHS = [
  "M-350 327.621L124.704 325.696C152.174 325.505 179.208 318.475 203.381 305.238L409.76 192.223C433.933 178.986 460.967 171.956 488.438 171.765L723.011 170.131C750.481 169.94 777.513 162.911 801.685 149.676L1008.1 36.6472C1032.27 23.4113 1059.31 16.3826 1086.78 16.1913L1321.35 14.5576C1348.82 14.3663 1375.85 7.33842 1400.02 -5.89601L1850 -139.1",
  "M-350 17.2935L45.7094 15.3684C73.1803 15.1771 100.214 8.1476 124.387 -5.0897L330.766 -118.104C354.939 -131.342 381.973 -138.371 409.444 -138.563L644.017 -140.196C671.486 -140.388 698.519 -147.416 722.691 -160.652L929.108 -273.68C953.28 -286.916 980.312 -293.945 1007.78 -294.136L1242.36 -295.77C1269.83 -295.961 1296.86 -302.989 1321.03 -316.224L1850 -449.428",
  "M-350 483.23L164.699 481.305C192.17 481.114 219.204 474.085 243.377 460.847L449.756 347.833C473.929 334.595 500.963 327.566 528.434 327.374L763.007 325.741C790.476 325.549 817.509 318.521 841.681 305.285L1048.1 192.257C1072.27 179.021 1099.3 171.992 1126.77 171.801L1361.35 170.167C1388.82 169.976 1415.85 162.948 1440.02 149.713L1850 16.5091",
  "M-350 89.2432L63.895 87.3181C91.3659 87.1268 118.4 80.0973 142.573 66.86L348.952 -46.1548C373.125 -59.3921 400.159 -66.4216 427.629 -66.6129L662.203 -68.2465C689.672 -68.4378 716.704 -75.4665 740.876 -88.7024L947.294 -201.731C971.466 -214.967 998.498 -221.995 1025.97 -222.187L1260.55 -223.82C1288.01 -224.012 1315.04 -231.04 1339.22 -244.274L1850 -377.478",
  "M-350 639.022L203.972 637.097C231.443 636.906 258.477 629.876 282.65 616.639L489.029 503.624C513.202 490.387 540.236 483.357 567.707 483.166L802.28 481.532C829.749 481.341 856.782 474.312 880.954 461.076L1087.37 348.048C1111.54 334.812 1138.58 327.783 1166.04 327.592L1400.62 325.958C1428.09 325.767 1455.12 318.739 1479.29 305.505L1850 172.301",
];

export default function SplashScreen({ onFinish }) {
  const [secondsLeft, setSecondsLeft] = useState(5);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;

  // Animated Equalizer Wave Bars
  const bar1 = useRef(new Animated.Value(4)).current;
  const bar2 = useRef(new Animated.Value(12)).current;
  const bar3 = useRef(new Animated.Value(8)).current;
  const bar4 = useRef(new Animated.Value(14)).current;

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

    // Continuous Equalizer Bouncing Bars
    const bounceBar = (anim, min, max, duration) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, { toValue: max, duration, useNativeDriver: false }),
          Animated.timing(anim, { toValue: min, duration, useNativeDriver: false }),
        ])
      ).start();
    };

    bounceBar(bar1, 3, 14, 300);
    bounceBar(bar2, 4, 16, 220);
    bounceBar(bar3, 3, 12, 280);
    bounceBar(bar4, 5, 15, 250);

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
      {/* 1. Web Stepped Contour Background Wireframe */}
      <View style={styles.backgroundContour} pointerEvents="none">
        <Svg
          width="100%"
          height="100%"
          viewBox="-200 -100 1800 1100"
          preserveAspectRatio="xMidYMid slice"
        >
          <G stroke="#7c3aed" strokeWidth="1.8" opacity="0.22">
            {CONTOUR_PATHS.map((d, idx) => (
              <Path key={idx} d={d} fill="none" />
            ))}
          </G>
        </Svg>
      </View>

      {/* 2. Top Header Bar (Matching Web Header: Logo Left, Skip Pill Right) */}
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

      {/* 3. Hero Section Body (Exact Web Hero Content & Layout) */}
      <View style={styles.heroContent}>
        {/* Floating Afrobeat Vibes Audio Player Pill */}
        <View style={styles.audioPlayerPill}>
          <View style={styles.equalizerRow}>
            <Animated.View style={[styles.eqBar, { height: bar1 }]} />
            <Animated.View style={[styles.eqBar, { height: bar2 }]} />
            <Animated.View style={[styles.eqBar, { height: bar3 }]} />
            <Animated.View style={[styles.eqBar, { height: bar4 }]} />
          </View>
          <Text style={styles.audioPillIcon}>🎵</Text>
          <Text style={styles.audioPillText}>Afrobeat Vibes</Text>
        </View>

        {/* Hero Headline (Exact text from web) */}
        <View style={styles.headlineBlock}>
          <Text style={styles.headlineDark}>Buy & Resell Tickets.</Text>
          <Text style={styles.headlinePurple}>Party Till DAWN.</Text>
        </View>

        {/* Hero Paragraph (Exact text from web) */}
        <Text style={styles.heroDescription}>
          Your direct ticket plug to discover events, sell out venues, or safely resell passes for any concert, rave, and festival across Nigeria.
        </Text>

        {/* Web Hero Action Buttons */}
        <View style={styles.ctaRow}>
          <TouchableOpacity
            style={styles.buyButton}
            activeOpacity={0.85}
            onPress={handleFinish}
          >
            <Text style={styles.buyButtonText}>Buy Tickets</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.sellButton}
            activeOpacity={0.85}
            onPress={handleFinish}
          >
            <Text style={styles.sellButtonText}>Sell Tickets</Text>
          </TouchableOpacity>
        </View>

        {/* 4. 3D Dancing Girl Hero Visual Area */}
        <View style={styles.dancerStage}>
          <Image
            source={require('../../assets/dancer.gif')}
            style={styles.dancerImage}
            resizeMode="contain"
          />
        </View>
      </View>

      {/* 5. Bottom Glowing 5-Second Progress Bar */}
      <View style={styles.bottomBar}>
        <View style={styles.progressBarTrack}>
          <Animated.View style={[styles.progressBarFill, { width: progressWidth }]} />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#f8f9fc', // Exact web hero background color
    zIndex: 9999,
    justifyContent: 'space-between',
  },
  backgroundContour: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.85,
  },
  topBar: {
    paddingTop: Platform.OS === 'ios' ? 54 : 38,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 20,
  },
  logoPill: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  realLogo: {
    width: 110,
    height: 28,
  },
  skipPill: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  skipText: {
    color: '#0f172a',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  heroContent: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 12,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  audioPlayerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 24,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.45)',
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  equalizerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 16,
    gap: 2.5,
    marginRight: 6,
  },
  eqBar: {
    width: 2.5,
    backgroundColor: '#a78bfa',
    borderRadius: 2,
  },
  audioPillIcon: {
    fontSize: 11,
    marginRight: 4,
  },
  audioPillText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  headlineBlock: {
    alignItems: 'center',
    marginBottom: 10,
  },
  headlineDark: {
    color: '#0f172a',
    fontSize: width < 380 ? 27 : 32,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: -0.8,
    lineHeight: width < 380 ? 33 : 38,
  },
  headlinePurple: {
    color: '#7c3aed', // Exact 2DAWN brand purple from web
    fontSize: width < 380 ? 27 : 32,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: -0.8,
    lineHeight: width < 380 ? 33 : 38,
  },
  heroDescription: {
    color: '#1e293b',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
    marginBottom: 16,
    maxWidth: 380,
  },
  ctaRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    maxWidth: 320,
    justifyContent: 'center',
    marginBottom: 10,
  },
  buyButton: {
    flex: 1,
    backgroundColor: '#7c3aed',
    paddingVertical: 12,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 5,
  },
  buyButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  sellButton: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    paddingVertical: 12,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sellButtonText: {
    color: '#0f172a',
    fontSize: 14,
    fontWeight: '700',
  },
  dancerStage: {
    width: '100%',
    height: height * 0.36,
    maxHeight: 280,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  dancerImage: {
    width: '100%',
    height: '100%',
  },
  bottomBar: {
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
  },
  progressBarTrack: {
    height: 4,
    backgroundColor: '#e2e8f0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#7c3aed',
    borderRadius: 2,
  },
});
