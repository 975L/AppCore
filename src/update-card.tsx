import { type ComponentType, useEffect, useRef, useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { applyUpdate, checkForUpdate, closeUpdate, laterUpdate, showHome, type UpdateKind, useUpdateAsked } from "./app-update.ts";
import { type CardColors, type CardFonts, CardQuestion, cardStyles, type CardWords, systemFonts } from "./card.tsx";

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
  const accepted = useRef(false);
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

  // A restart happens at once; the App Store's sheet waits for the card to be gone, or it would leave with it
  const accept = () => {
    accepted.current = "ios" === Platform.OS && toStore;
    closeUpdate();
    if (!accepted.current) {
      void applyUpdate(shown);
    }
  };

  // The card gone, which only an iPhone waits for: the store was accepted, whatever a download just over makes the card offer since
  const dismissed = () => {
    if (accepted.current) {
      accepted.current = false;
      void applyUpdate("store");
    }
  };

  const later = (
    <Pressable style={cardStyles.button} onPress={() => void laterUpdate()} accessibilityRole="button">
      <Text style={[cardStyles.buttonText, fonts.button, { color: colors.text }]}>{said.later}</Text>
    </Pressable>
  );

  return (
    <Modal
      visible={null !== asked}
      transparent
      animationType="fade"
      supportedOrientations={["portrait", "landscape"]}
      onRequestClose={() => void laterUpdate()}
      onDismiss={dismissed}
    >
      {gated && toStore && undefined !== Gate ? (
        <View style={[styles.gate, { backgroundColor: colors.surface }]}>
          <Gate onPass={accept} />
          {later}
        </View>
      ) : (
        <View style={cardStyles.veil}>
          <View style={[cardStyles.card, { backgroundColor: colors.surface }]} accessibilityViewIsModal>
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
    </Modal>
  );
}

const styles = StyleSheet.create({
  gate: { flex: 1, paddingVertical: 48 },
});
