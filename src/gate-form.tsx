/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { type CardFonts, systemFonts } from "./card.tsx";
import { isSolved, makeChallenge } from "./gate.ts";

// Its colours: the words, the field with its edge and what is typed in it, the button and its words, a wrong answer
export type GateColors = { text: string; field: string; border: string; onField: string; main: string; onMain: string; error: string };

// Its words, in the language of the app, the question receiving the sum
export type GateWords = { title: string; question: (sum: string) => string; submit: string; wrong: string };

type Props = {
  colors: GateColors;
  words: GateWords;
  // Called once the parent has passed
  onPass: () => void;
  fonts?: CardFonts;
  // The height of the field and of the button, larger in an app for small hands
  touchTarget?: number;
};

// The sum asked in an app made for children, before what only a parent may open
export function GateForm({ colors, words, onPass, fonts = systemFonts, touchTarget = 52 }: Props) {
  const [challenge, setChallenge] = useState(() => makeChallenge());
  const [typed, setTyped] = useState("");
  const [wrong, setWrong] = useState(false);
  const question = words.question(challenge.question);

  // Opens on the right answer; a wrong one asks another sum, so answers cannot be tried one after the other
  const submit = () => {
    if (isSolved(challenge, typed)) {
      onPass();

      return;
    }
    setWrong(true);
    setTyped("");
    setChallenge(makeChallenge());
  };

  return (
    <View style={styles.gate}>
      <Text style={[styles.title, fonts.title, { color: colors.text }]} accessibilityRole="header">
        {words.title}
      </Text>
      <Text style={[styles.sum, fonts.title, { color: colors.text }]}>{question}</Text>
      <TextInput
        style={[
          styles.sum,
          styles.field,
          fonts.title,
          { height: touchTarget, backgroundColor: colors.field, borderColor: colors.border, color: colors.onField },
        ]}
        value={typed}
        onChangeText={setTyped}
        onSubmitEditing={submit}
        keyboardType="number-pad"
        maxLength={3}
        autoFocus
        accessibilityLabel={question}
      />
      {wrong && (
        <Text style={[styles.wrong, fonts.text, { color: colors.error }]} accessibilityRole="alert">
          {words.wrong}
        </Text>
      )}
      <Pressable
        style={[styles.button, { minHeight: touchTarget, borderRadius: touchTarget / 2, backgroundColor: colors.main }]}
        onPress={submit}
        accessibilityRole="button"
      >
        <Text style={[styles.buttonText, fonts.button, { color: colors.onMain }]}>{words.submit}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  gate: { flex: 1, alignItems: "center", padding: 24, paddingTop: 48, gap: 20 },
  title: { fontSize: 20, textAlign: "center", marginTop: 8 },
  sum: { fontSize: 28, textAlign: "center" },
  field: { width: 140, borderRadius: 16, borderWidth: 2 },
  wrong: { fontSize: 16, textAlign: "center" },
  button: { paddingHorizontal: 32, alignItems: "center", justifyContent: "center" },
  buttonText: { fontSize: 18 },
});
