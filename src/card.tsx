import { Pressable, StyleSheet, Text, type TextStyle } from "react-native";

// The colours of a card: its ground and the words on it, its button and the words on it
export type CardColors = { surface: string; text: string; main: string; onMain: string };

// What a card asks: its title, its text and the button saying yes
export type CardWords = { title: string; text: string; yes: string };

// The app's own type for the title, the text and the buttons
export type CardFonts = { title: TextStyle; text: TextStyle; button: TextStyle };

// The phone's own font, for an app that names none
export const systemFonts: CardFonts = { title: { fontWeight: "800" }, text: {}, button: { fontWeight: "700" } };

// The look shared by the cards shown over the app: a veil, the card, its title, text and buttons
export const cardStyles = StyleSheet.create({
  veil: { flex: 1, backgroundColor: "rgba(0, 0, 0, 0.6)", alignItems: "center", justifyContent: "center", padding: 24 },
  card: { width: "100%", maxWidth: 440, borderRadius: 20, padding: 24, gap: 14 },
  title: { fontSize: 21 },
  text: { fontSize: 16, lineHeight: 23 },
  button: { minHeight: 52, borderRadius: 14, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
  buttonText: { fontSize: 17, textAlign: "center" },
  dim: { opacity: 0.5 },
});

// The question of a card, its button dimmed while busy
export function CardQuestion({
  words,
  colors,
  fonts = systemFonts,
  onYes,
  busy = false,
}: {
  words: CardWords;
  colors: CardColors;
  fonts?: CardFonts;
  onYes: () => void;
  busy?: boolean;
}) {
  return (
    <>
      <Text style={[cardStyles.title, fonts.title, { color: colors.text }]} accessibilityRole="header">
        {words.title}
      </Text>
      <Text style={[cardStyles.text, fonts.text, { color: colors.text }]}>{words.text}</Text>
      <Pressable
        style={[cardStyles.button, { backgroundColor: colors.main }, busy && cardStyles.dim]}
        onPress={onYes}
        disabled={busy}
        accessibilityRole="button"
      >
        <Text style={[cardStyles.buttonText, fonts.button, { color: colors.onMain }]}>{words.yes}</Text>
      </Pressable>
    </>
  );
}
