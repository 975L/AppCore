/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { type CardColors, type CardFonts, CardOver, CardQuestion, cardStyles, systemFonts } from "./card.tsx";
import type { SignInOf } from "./sign-in.ts";

// Its words, in the language of the app
export type WelcomeWords = { title: string; text: string; yes: string; later: string; close: string; done: string; failed: string };

type Props = {
  // The app's own sign-in, whose welcome is shown
  signIn: Pick<SignInOf, "addPasskey" | "closeWelcome" | "useWelcome">;
  colors: CardColors;
  words: WelcomeWords;
  fonts?: CardFonts;
};

// Over any screen once signed in: what the site had to say, then whether this phone's fingerprint or face signs in next time, asked once
export function WelcomeCard({ signIn, colors, words, fonts = systemFonts }: Props) {
  const welcome = signIn.useWelcome();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  if (null === welcome) {
    return null;
  }
  const close = () => {
    setResult(null);
    void signIn.closeWelcome();
  };
  const add = async (grant: string) => {
    setBusy(true);
    const { status } = await signIn.addPasskey(grant);
    setBusy(false);
    if ("cancelled" === status) {
      close();

      return;
    }
    setResult("connected" === status ? words.done : words.failed);
  };
  // The phone's back button closes the card, except while the fingerprint is being added: its answer would then land on a card gone
  const back = () => {
    if (!busy) {
      close();
    }
  };
  const { notice, grant } = welcome;
  const asking = null !== grant && null === result;
  const textStyle = [cardStyles.text, fonts.text, { color: colors.text }];

  return (
    <CardOver onBack={back}>
      <View style={cardStyles.veil}>
        <View style={[cardStyles.card, { backgroundColor: colors.surface }]}>
          {null !== notice && <Text style={textStyle}>{notice}</Text>}
          {asking && <CardQuestion words={words} colors={colors} fonts={fonts} onYes={() => void add(grant)} busy={busy} />}
          {null !== result && <Text style={textStyle}>{result}</Text>}
          <Pressable style={cardStyles.button} onPress={close} disabled={busy} accessibilityRole="button">
            <Text style={[cardStyles.buttonText, fonts.button, { color: colors.text }]}>{asking ? words.later : words.close}</Text>
          </Pressable>
        </View>
      </View>
    </CardOver>
  );
}
