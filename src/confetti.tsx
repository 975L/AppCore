/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, useWindowDimensions, View } from "react-native";

const festive = ["#fbb900", "#7cc0f0", "#f6ecd9", "#e85d75", "#6fcf97"];
const pieces = 70;

type Flight = { x: number; rise: number; fall: number; size: number; spin: string };

// Each piece's own flight, drawn once: where it lands, how high it climbs first, its size and its spin
const drawFlights = (width: number, height: number): Flight[] =>
  Array.from({ length: pieces }, () => ({
    x: (Math.random() - 0.5) * width * 1.1,
    rise: -(0.15 + Math.random() * 0.3) * height,
    fall: (0.35 + Math.random() * 0.35) * height,
    size: 6 + Math.random() * 7,
    spin: `${Math.round((Math.random() - 0.5) * 1440)}deg`,
  }));

// A burst of confetti thrown up from the middle of the screen, then falling. Played once, and not at all for whoever asked the phone for less motion
export function Confetti({ colors = festive }: { colors?: readonly string[] }) {
  const { width, height } = useWindowDimensions();
  const [progress] = useState(() => new Animated.Value(0));

  // Drawn for the screen as it was at first: turning the phone does not throw them again
  const [flights] = useState(() => drawFlights(width, height));
  const [flying, setFlying] = useState(false);

  // The phone's answer arriving after the screen left starts nothing
  useEffect(() => {
    let shown = true;
    let animation: Animated.CompositeAnimation | undefined;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (reduced || !shown) {
          return;
        }
        setFlying(true);
        animation = Animated.timing(progress, {
          toValue: 1,
          duration: 2600,
          easing: Easing.out((time) => Easing.quad(time)),
          useNativeDriver: true,
        });
        animation.start(() => setFlying(false));
      })
      .catch(() => {});

    return () => {
      shown = false;
      animation?.stop();
    };
  }, [progress]);

  if (!flying) {
    return null;
  }

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {flights.map((flight, index) => (
        <Animated.View
          key={index}
          style={{
            position: "absolute",
            left: width / 2,
            top: height * 0.4,
            width: flight.size,
            height: flight.size * 0.6,
            borderRadius: 2,
            backgroundColor: colors[index % colors.length],
            opacity: progress.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, flight.x] }) },
              { translateY: progress.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, flight.rise, flight.fall] }) },
              { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ["0deg", flight.spin] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}
