import React, { useEffect, useRef } from 'react';
import {
  View,
  Image,
  TouchableWithoutFeedback,
  StyleSheet,
  Animated,
  StatusBar,
} from 'react-native';

export default function SplashScreen({ onFinish }) {
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // 5-second splash screen duration, then smooth fade into main app
    const timer = setTimeout(() => {
      handleFinish();
    }, 5000);

    return () => clearTimeout(timer);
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

  return (
    <TouchableWithoutFeedback onPress={handleFinish}>
      <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
        <StatusBar barStyle="light-content" backgroundColor="#090a0c" />
        
        {/* Full Screen 3D Dancing Girl Loop (Native 0ms instant offline load) */}
        <Image
          source={require('../../assets/dancer.gif')}
          style={styles.dancerImage}
          resizeMode="cover"
        />
      </Animated.View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#090a0c',
    zIndex: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dancerImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
});
