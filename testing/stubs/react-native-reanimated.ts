// A move that plays nothing, whatever it is asked: each setting gives it back
const move = { delay: () => move, duration: () => move, springify: () => move, damping: () => move };

export const FadeIn = move;
export const FadeOut = move;
export const ZoomIn = move;

// The animated views, plain names a test renderer shows with their props
export default { View: "Animated.View" };
