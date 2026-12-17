import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

interface RevealBlockProps {
  children: React.ReactNode;
  delay?: number;
  translateY?: number;
  style?: StyleProp<ViewStyle>;
  onLayoutY?: (y: number) => void;
}

export function RevealBlock({
  children,
  delay = 0,
  translateY = 14,
  style,
  onLayoutY,
}: RevealBlockProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const offset = useRef(new Animated.Value(translateY)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(Boolean(enabled));
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1);
      offset.setValue(0);
      return;
    }

    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 460,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(offset, {
        toValue: 0,
        duration: 480,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [delay, offset, opacity, reduceMotion]);

  if (Platform.OS === 'web') {
    return (
      <View
        onLayout={
          onLayoutY ? (e) => onLayoutY(e.nativeEvent.layout.y) : undefined
        }
        style={style}
      >
        <Animated.View
          style={{
            opacity,
            transform: [{ translateY: offset }],
          }}
        >
          {children}
        </Animated.View>
      </View>
    );
  }

  return (
    <Animated.View
      onLayout={
        onLayoutY ? (e) => onLayoutY(e.nativeEvent.layout.y) : undefined
      }
      style={[
        style,
        {
          opacity,
          transform: [{ translateY: offset }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

export function webHoverTransitionStyle(): ViewStyle {
  if (Platform.OS !== 'web') return {};
  return {
    transitionProperty: 'transform, box-shadow, border-color, background-color',
    transitionDuration: '180ms',
    transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
  } as ViewStyle;
}
