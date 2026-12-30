/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import type { ReactTestInstance } from "react-test-renderer";

import { asked } from "../testing/stubs/expo-screen-orientation.ts";
import { players } from "../testing/stubs/expo-video.ts";
import { Platform } from "../testing/stubs/react-native.ts";
import { createElement, during, render } from "./render.ts";

const { Video, VideoCard } = await import("../src/video.tsx");
const source = "https://example.com/item-1.mp4";

// The views of a kind on screen
const views = (root: ReactTestInstance, kind: string) => root.findAll((node) => kind === (node.type as unknown));

beforeEach(() => {
  asked.last = null;
  players.length = 0;
  Platform.OS = "ios";
});

test("shows a video with the phone's controls, waiting for its reader", async () => {
  const { root } = await render(createElement(Video, { source }));
  const [view] = views(root, "VideoView");

  assert.equal(view.props.nativeControls, true);
  assert.equal(view.props.fullscreenOptions.orientation, "landscape");
  assert.equal(view.props.player.source, source);
  assert.equal(view.props.player.playing, false);
});

test("loads nothing before the poster is touched, then plays", async () => {
  const poster = createElement("Poster");
  const { root } = await render(createElement(VideoCard, { source, poster, label: "Watch item-1" }));
  const [button] = views(root, "Pressable");
  assert.equal(views(root, "Poster").length, 1);
  assert.equal(button.props.accessibilityLabel, "Watch item-1");
  assert.equal(players.length, 0);

  await during(() => button.props.onPress());
  assert.equal(views(root, "Pressable").length, 0);
  assert.equal(views(root, "VideoView")[0].props.player.playing, true);
});

test("waits behind the poster again when given another file", async () => {
  const shown = await render(createElement(VideoCard, { source, label: "Watch item-1" }));
  await during(() => views(shown.root, "Pressable")[0].props.onPress());
  players.length = 0;
  await during(() => shown.update(createElement(VideoCard, { source: "https://example.com/item-2.mp4", label: "Watch item-2" })));

  assert.equal(views(shown.root, "Pressable")[0].props.accessibilityLabel, "Watch item-2");
  assert.equal(players.length, 0);
});

test("pauses once its screen is covered by another one", async () => {
  const card = (paused: boolean) => createElement(VideoCard, { source, label: "Watch item-1", paused });
  const shown = await render(card(false));
  await during(() => views(shown.root, "Pressable")[0].props.onPress());
  assert.equal(views(shown.root, "VideoView")[0].props.player.playing, true);

  await during(() => shown.update(card(true)));
  assert.equal(views(shown.root, "VideoView")[0].props.player.playing, false);
});

test("frees an iPhone kept upright for the time of the full screen", async () => {
  const { root } = await render(createElement(Video, { source }));
  const [view] = views(root, "VideoView");
  assert.equal(asked.last, null);

  await during(() => view.props.onFullscreenEnter());
  assert.equal(asked.last, "free");

  await during(() => view.props.onFullscreenExit());
  assert.equal(asked.last, "portrait");
});

test("sets the iPhone upright again when the screen is left in full screen", async () => {
  const shown = await render(createElement(Video, { source }));
  await during(() => views(shown.root, "VideoView")[0].props.onFullscreenEnter());
  await during(() => shown.unmount());

  assert.equal(asked.last, "portrait");
});

test("leaves Android to turn its own full screen", async () => {
  Platform.OS = "android";
  const { root } = await render(createElement(Video, { source }));
  const [view] = views(root, "VideoView");
  await during(() => view.props.onFullscreenEnter());
  await during(() => view.props.onFullscreenExit());

  assert.equal(asked.last, null);
});
