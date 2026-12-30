/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

// A player as a screen sets it, read by a test
class Player {
  source: string | null;
  loop = false;
  playing = false;

  constructor(source: string | null) {
    this.source = source;
  }

  play() {
    this.playing = true;
  }

  pause() {
    this.playing = false;
  }
}

// The players made since the test emptied the list
export const players: Player[] = [];

export function useVideoPlayer(source: string | null, setup?: (player: Player) => void) {
  const player = new Player(source);
  setup?.(player);
  players.push(player);

  return player;
}

// The view, a plain name a test renderer shows with its props
export const VideoView = "VideoView";
