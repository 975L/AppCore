/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { useVideoPlayer, VideoView, type VideoViewProps } from "expo-video";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Platform, Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";

import { holdTurning } from "./orientation.ts";

type VideoProps = {
  // The address of the file, an MP4 the site serves
  source: string;
  // Whether it starts by itself, once a touch has asked for it
  autoPlay?: boolean;
  // Whether its screen is covered by another one: it is paused, and left so for its reader to start again
  paused?: boolean;
  // Added to its frame, 16:9 on black by default
  style?: StyleProp<ViewStyle>;
};

type VideoCardProps = Pick<VideoProps, "source" | "paused" | "style"> & {
  // The app's poster, filling the frame; without it, the play mark on black
  poster?: ReactNode;
  // What a screen reader says of the button
  label: string;
};

// Android opens the full screen in a window of its own, turned by this alone
const fullscreen: VideoViewProps["fullscreenOptions"] = { enable: true, orientation: "landscape" };

// A video played with the phone's own controls, in landscape in full screen
export function Video({ source, autoPlay = false, paused = false, style }: VideoProps) {
  const player = useVideoPlayer(source, (created) => {
    if (autoPlay) {
      created.play();
    }
  });

  // A screen covered by another one stays mounted, its video would go on being heard
  useEffect(() => {
    if (paused) {
      player.pause();
    }
  }, [paused, player]);

  // An iPhone kept upright by the app would keep its full screen upright too: it is freed for that time, even when the screen is left meanwhile
  const release = useRef<(() => void) | null>(null);
  const settle = () => {
    release.current?.();
    release.current = null;
  };
  const free = () => {
    if ("ios" === Platform.OS) {
      release.current ??= holdTurning();
    }
  };
  useEffect(() => settle, []);

  return (
    <VideoView
      player={player}
      style={[styles.frame, style]}
      contentFit="contain"
      nativeControls
      fullscreenOptions={fullscreen}
      onFullscreenEnter={free}
      onFullscreenExit={settle}
    />
  );
}

// A video behind its poster, played once touched: nothing is loaded from the site before
export function VideoCard({ source, poster, label, paused, style }: VideoCardProps) {
  // The file touched, another one given since then waiting behind its own poster
  const [touched, setTouched] = useState<string | null>(null);
  if (source === touched) {
    return <Video source={source} style={style} paused={paused} autoPlay />;
  }

  return (
    <Pressable
      style={[styles.frame, style]}
      onPress={() => {
        setTouched(source);
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {poster}
      <View style={styles.play}>
        <Svg width={28} height={28} viewBox="0 0 24 24">
          <Path fill="#ffffff" d="M8 5v14l11-7z" />
        </Svg>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: "100%",
    aspectRatio: 16 / 9,
    overflow: "hidden",
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  play: { width: 64, height: 64, borderRadius: 32, backgroundColor: "rgba(0, 0, 0, 0.6)", alignItems: "center", justifyContent: "center" },
});
