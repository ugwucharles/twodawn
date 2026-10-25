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
import { WebView } from 'react-native-webview';
import { BlurView } from 'expo-blur';
import { THEME } from '../constants/theme';

const { width, height } = Dimensions.get('window');

const THREE_DANCER_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body, html { width: 100%; height: 100%; overflow: hidden; background: #090a0c; }
    #canvas-container { width: 100%; height: 100%; position: absolute; }
  </style>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js"></script>
</head>
<body>
  <div id="canvas-container"></div>
  <script>
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0.1, 3.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    document.getElementById('canvas-container').appendChild(renderer.domElement);

    // Dynamic nightclub lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const purpleSpot = new THREE.SpotLight(0x8b5cf6, 4.0);
    purpleSpot.position.set(2, 4, 3);
    scene.add(purpleSpot);

    const cyanSpot = new THREE.SpotLight(0x06b6d4, 3.0);
    cyanSpot.position.set(-2, 3, 2);
    scene.add(cyanSpot);

    let mixer = null;
    let model = null;
    const loader = new THREE.GLTFLoader();

    loader.load(
      'https://twodawn.com.ng/dancer.glb',
      function (gltf) {
        model = gltf.scene;
        model.position.set(0, -0.9, 0);
        model.scale.set(1.05, 1.05, 1.05);
        scene.add(model);

        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(model);
          const action = mixer.clipAction(gltf.animations[0]);
          action.play();
        }
      },
      undefined,
      function (error) {
        console.error('Error loading dancer GLB:', error);
      }
    );

    const clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      const delta = clock.getDelta();
      if (mixer) mixer.update(delta);
      if (model) model.rotation.y += delta * 0.35;
      renderer.render(scene, camera);
    }
    animate();
  </script>
</body>
</html>
`;

export default function SplashScreen({ onFinish }) {
  const [secondsLeft, setSecondsLeft] = useState(5);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // 5-second progress bar animation
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 5000,
      useNativeDriver: false,
    }).start();

    // 1-second interval counter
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
      duration: 400,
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
      {/* 3D Dancing Girl Canvas in Background */}
      <View style={styles.webContainer}>
        <WebView
          originWhitelist={['*']}
          source={{ html: THREE_DANCER_HTML }}
          style={styles.webView}
          scrollEnabled={false}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          allowsInlineMediaPlayback={true}
        />
      </View>

      {/* Top Glass Bar with Real Logo & Skip Pill */}
      <View style={styles.topBar}>
        <Image
          source={require('../../assets/logo-white2.png')}
          style={styles.realLogo}
          resizeMode="contain"
        />

        <TouchableOpacity style={styles.skipPill} onPress={handleFinish} activeOpacity={0.8}>
          <Text style={styles.skipText}>Skip {secondsLeft}s ➔</Text>
        </TouchableOpacity>
      </View>

      {/* Bottom Floating Glass Card with Tagline & Progress */}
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
  webContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  webView: {
    backgroundColor: 'transparent',
  },
  topBar: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 54 : 36,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 10,
  },
  realLogo: {
    width: 140,
    height: 38,
  },
  skipPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  skipText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  bottomCardContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 44 : 28,
    left: 20,
    right: 20,
  },
  glassCard: {
    backgroundColor: 'rgba(18, 19, 24, 0.78)',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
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
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: THEME.colors.primary,
    borderRadius: 2,
  },
});
