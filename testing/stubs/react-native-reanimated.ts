/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

// A move that plays nothing, whatever it is asked: each setting gives it back
const move = { delay: () => move, duration: () => move, springify: () => move, damping: () => move };

export const FadeIn = move;
export const FadeOut = move;
export const ZoomIn = move;

// The animated views, plain names a test renderer shows with their props
export default { View: "Animated.View" };
