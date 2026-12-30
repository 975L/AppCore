/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { type ComponentType, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { applyUpdate, checkForUpdate, closeUpdate, laterUpdate, showHome, type UpdateKind, useUpdateAsked } from "./app-update.ts";
import { type CardColors, type CardFonts, CardOver, CardQuestion, cardStyles, type CardWords, systemFonts } from "./card.tsx";

// Its words, in the language of the app
export type UpdateWords = CardWords & { later: string };

type Props = {
  colors: CardColors;
  words: (kind: UpdateKind) => UpdateWords;
  fonts?: CardFonts;
  // Whether the app's home is on screen: a restart is asked for there as soon as its download is over, elsewhere once back in the app
  home?: boolean;
  // What an app for children puts before the App Store, as Apple wants: a parental gate, calling "onPass" once passed
  Gate?: ComponentType<{ onPass: () => void }>;
};

// Over any screen: a newer version waiting in the App Store (iPhone), or a restart for what Google Play or the app downloaded, in the words of what it offers
export function UpdateCard({ colors, words, fonts = systemFonts, home = false, Gate }: Props) {
  const asked = useUpdateAsked();
  const [gated, setGated] = useState(false);

  // The kind last offered, kept while the card fades out
  const [shown, setShown] = useState<UpdateKind>("restart");
  if (null !== asked && asked !== shown) {
    setShown(asked);
  }
  const said = words(shown);
  const toStore = "store" === shown;

  useEffect(() => {
    void checkForUpdate();
  }, []);
  useEffect(() => {
    showHome(home);

    return () => {
      showHome(false);
    };
  }, [home]);

  // The kind accepted is applied, whatever a download just over makes the card offer since
  const accept = () => {
    closeUpdate();
    void applyUpdate(shown);
  };

  const later = (
    <Pressable style={cardStyles.button} onPress={() => void laterUpdate()} accessibilityRole="button">
      <Text style={[cardStyles.buttonText, fonts.button, { color: colors.text }]}>{said.later}</Text>
    </Pressable>
  );

  return (
    <CardOver visible={null !== asked} onBack={() => void laterUpdate()}>
      {gated && toStore && undefined !== Gate ? (
        <View style={[styles.gate, { backgroundColor: colors.surface }]}>
          <Gate onPass={accept} />
          {later}
        </View>
      ) : (
        <View style={cardStyles.veil}>
          <View style={[cardStyles.card, { backgroundColor: colors.surface }]}>
            <CardQuestion
              words={said}
              colors={colors}
              fonts={fonts}
              onYes={toStore && undefined !== Gate ? () => setGated(true) : accept}
            />
            {later}
          </View>
        </View>
      )}
    </CardOver>
  );
}

const styles = StyleSheet.create({
  gate: { flex: 1, paddingVertical: 48 },
});
