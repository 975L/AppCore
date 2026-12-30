/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { type ReactNode, useEffect, useEffectEvent } from "react";
import { Pressable, StyleSheet, Text, type TextStyle } from "react-native";
import Animated, { FadeIn, FadeOut, ZoomIn } from "react-native-reanimated";

// The colours of the placard: its ground, its title, its tagline and its pitch
export type PlacardColors = { background: string; title: string; tagline: string; pitch: string };

// Its words, in the language of the app: a screen reader says the first three, then skip as the hint of the touch leaving it
export type PlacardWords = { title: string; tagline: string; pitch: string; skip: string };

// The app's own type for these words, the phone's by default
export type PlacardFonts = { title?: TextStyle; tagline?: TextStyle; pitch?: TextStyle };

type Props = {
  // The app's logo, at the size it wants
  logo: ReactNode;
  words: PlacardWords;
  colors: PlacardColors;
  fonts?: PlacardFonts;
  // How long it stays, in milliseconds
  duration?: number;
  // Takes the placard off the screen, from the app's own state
  onDone: () => void;
};

// Intro showing logo, name, tagline and pitch before the first screen, skipped by a touch, Reanimated honouring reduced motion
export function Placard({ logo, words, colors, fonts = {}, duration = 4000, onDone }: Props) {
  // The latest onDone is called without the wait starting again each time the app gives a new one
  const leave = useEffectEvent(() => {
    onDone();
  });
  useEffect(() => {
    const timer = setTimeout(() => {
      leave();
    }, duration);

    return () => {
      clearTimeout(timer);
    };
  }, [duration]);

  return (
    <Animated.View style={[styles.screen, { backgroundColor: colors.background }]} exiting={FadeOut.duration(350)} accessibilityViewIsModal>
      <Pressable
        style={styles.fill}
        onPress={onDone}
        accessibilityRole="button"
        accessibilityLabel={[words.title, words.tagline, words.pitch].join(", ")}
        accessibilityHint={words.skip}
      >
        <Animated.View entering={ZoomIn.springify().damping(14)}>{logo}</Animated.View>
        <Animated.View entering={FadeIn.delay(400).duration(500)} style={styles.words}>
          <Text style={[styles.title, fonts.title, { color: colors.title }]}>{words.title}</Text>
          <Text style={[styles.tagline, fonts.tagline, { color: colors.tagline }]}>{words.tagline}</Text>
          <Text style={[styles.pitch, fonts.pitch, { color: colors.pitch }]}>{words.pitch}</Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { ...StyleSheet.absoluteFill },
  fill: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  words: { alignItems: "center", marginTop: 24, maxWidth: 420 },
  title: { fontSize: 40, textAlign: "center" },
  tagline: { fontSize: 17, marginTop: 6, textAlign: "center" },
  pitch: { fontSize: 15, lineHeight: 22, marginTop: 14, textAlign: "center" },
});
