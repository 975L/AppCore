/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { type ComponentType, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { type CardFonts, systemFonts } from "./card.tsx";
import { openPage } from "./page.ts";
import type { Offer, Outcome, SignInOf } from "./sign-in.ts";

// Its colours: its buttons and the words on them, its words on the ground it stands on, the fields and what is typed in them, a refusal
export type FormColors = { main: string; onMain: string; ink: string; field: string; fieldInk: string; error: string };

// Its words, in the language of the app
export type FormWords = {
  passkey: string;
  continueWith: (name: string) => string;
  or: string;
  email: string;
  password: string;
  submit: string;
  // The button standing alone when the site answers nothing
  browser: string;
  forgottenPassword: string;
  register: string;
  failed: string;
  passkeyUnknown: string;
  // The link to the site's page: once given, a provider without a window in the app is left to that page
  onSite?: string;
};

// The words of the children's side
export type ChildWords = { under15: string; over15: string; pseudo: string; forgottenPseudo: string; registerChild: string };

// The side chosen where children have profiles: a child's pseudo or a member's address
export type Side = "child" | "member";

// What the button of a side receives, the side chosen being null until one is
export type DoorProps = { side: Side; label: string; chosen: Side | null; onPress: () => void; colors: FormColors; fonts: CardFonts };

type SignIn = Pick<
  SignInOf,
  "fetchOffer" | "hasPasskeys" | "isNative" | "signInAsChild" | "signInOnSite" | "signInWith" | "signInWithPasskey" | "signInWithPassword"
>;
type Session = { currentSession: () => Promise<unknown> };
type Run = (way: () => Promise<Outcome>) => void;

type Props = {
  // The app's own sign-in, and the session it opens
  signIn: SignIn;
  session: Session;
  colors: FormColors;
  words: FormWords;
  // Without them, children are not offered to sign in, whatever the site says
  childWords?: ChildWords;
  fonts?: CardFonts;
  // The app's own button for a side, in place of the plain one
  Door?: ComponentType<DoorProps>;
  // What an app for children puts before the site's pages linked on their side: a parental gate, calling "onPass" once passed
  Gate?: ComponentType<{ onPass: () => void }>;
};

// What every part of the form is given
type Shared = { signIn: SignIn; colors: FormColors; words: FormWords; fonts: CardFonts; busy: boolean; run: Run };

// What the site offers, undefined until it answered, and whether this phone can use its keys on it
function useOffer(signIn: SignIn) {
  const [offer, setOffer] = useState<Offer | null | undefined>(undefined);
  const [passkeys, setPasskeys] = useState(false);

  // Asked once the form shows, an answer arriving after it left dropped
  useEffect(() => {
    let shown = true;
    void Promise.all([signIn.fetchOffer(), signIn.hasPasskeys()]).then(([read, held]) => {
      if (shown) {
        setOffer(read);
        setPasskeys(held && true === read?.passkeys);
      }
    });

    return () => {
      shown = false;
    };
  }, [signIn]);

  return { offer, passkeys };
}

// One way in tried at a time, and what is said when it fails
function useAttempt(session: Session, words: FormWords) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const running = useRef(false);

  // A phone already connected, its keystore read late, is not connected a second time
  const tryOnce = async (way: () => Promise<Outcome>) => {
    if (null !== (await session.currentSession())) {
      return;
    }
    setBusy(true);
    setMessage(null);
    const outcome = await way();
    if ("refused" === outcome.status) {
      setMessage(outcome.message);
    } else if ("failed" === outcome.status) {
      setMessage(words.failed);
    } else if ("unknown" === outcome.status) {
      setMessage(words.passkeyUnknown);
    }
  };

  // Held before any wait, so a quick second tap is turned away
  const run = async (way: () => Promise<Outcome>) => {
    if (running.current) {
      return;
    }
    running.current = true;
    try {
      await tryOnce(way);
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  return { busy, message, run, forget: () => setMessage(null) };
}

// The children's side, null where the site has none or the screen does not offer it
const childrenSide = (offer: Offer | null, words?: ChildWords) =>
  offer?.children && undefined !== words ? { ...offer.children, words } : null;

// Signs in inside the app with only what the site offers, the site's browser page standing in when the site answers nothing
export function SignInForm({ signIn, session, colors, words, childWords, fonts = systemFonts, Door = PlainDoor, Gate }: Props) {
  const { offer, passkeys } = useOffer(signIn);
  const { busy, message, run, forget } = useAttempt(session, words);
  const [side, setSide] = useState<Side | null>(null);

  if (undefined === offer) {
    return <ActivityIndicator color={colors.main} />;
  }
  const children = childrenSide(offer, childWords);
  const shared = { signIn, colors, words, fonts, busy, run };
  const choose = (next: Side) => {
    setSide(next);
    forget();
  };

  return (
    <View style={styles.form} testID="sign-in-form">
      {null === offer && <Action {...shared} label={words.browser} onPress={() => void run(signIn.signInOnSite)} />}
      {null !== children && (
        <View style={styles.doors} accessibilityRole="radiogroup">
          <Door side="child" label={children.words.under15} chosen={side} onPress={() => choose("child")} colors={colors} fonts={fonts} />
          <Door side="member" label={children.words.over15} chosen={side} onPress={() => choose("member")} colors={colors} fonts={fonts} />
        </View>
      )}
      {null !== children && "child" === side && <ChildWay {...shared} side={children} Gate={Gate} />}
      {null !== offer && (null === children || "member" === side) && <MemberWays {...shared} offer={offer} passkeys={passkeys} />}
      {null !== message && (
        <Text style={[styles.message, fonts.text, { color: colors.error }]} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {message}
        </Text>
      )}
    </View>
  );
}

type ChildWayProps = Shared & Pick<Props, "Gate"> & { side: NonNullable<ReturnType<typeof childrenSide>> };

// A child's pseudo and password, then the site's pages for their parent, the app's gate standing before them where it has one
function ChildWay({ side, Gate, ...shared }: ChildWayProps) {
  const [gated, setGated] = useState<string | null>(null);
  if (undefined !== Gate && null !== gated) {
    const leave = () => {
      setGated(null);
      void openPage(gated);
    };

    return <Gate onPass={leave} />;
  }

  return (
    <Credentials
      {...shared}
      label={side.words.pseudo}
      enter={shared.signIn.signInAsChild}
      open={undefined === Gate ? undefined : setGated}
      links={[
        [side.words.forgottenPseudo, side.forgotten],
        [side.words.registerChild, side.register],
      ]}
    />
  );
}

// A member's ways in: the phone's key, the providers, the address and its password, then the site's page when the app names it
function MemberWays({ offer, passkeys, ...shared }: Shared & { offer: Offer; passkeys: boolean }) {
  const { signIn, colors, words, fonts, busy, run } = shared;
  const providers = undefined === words.onSite ? offer.providers : offer.providers.filter(signIn.isNative);

  return (
    <>
      {passkeys && <Action {...shared} label={words.passkey} onPress={() => run(signIn.signInWithPasskey)} />}
      {providers.map((provider) => (
        <Action
          {...shared}
          key={provider.key}
          label={words.continueWith(provider.name)}
          icon={provider.key}
          onPress={() => run(() => signIn.signInWith(provider))}
        />
      ))}
      {(passkeys || 0 < providers.length) && <Text style={[styles.or, fonts.text, { color: colors.ink }]}>{words.or}</Text>}
      <Credentials
        {...shared}
        key="member"
        email
        label={words.email}
        enter={signIn.signInWithPassword}
        links={[
          [words.forgottenPassword, offer.forgotten],
          [words.register, offer.register],
        ]}
      />
      {undefined !== words.onSite && (
        <Pressable style={styles.link} onPress={() => run(signIn.signInOnSite)} disabled={busy} accessibilityRole="button">
          <Text style={[styles.linkText, fonts.text, { color: colors.ink }]}>{words.onSite}</Text>
        </Pressable>
      )}
    </>
  );
}

type CredentialsProps = Shared & {
  label: string;
  email?: boolean;
  enter: (name: string, password: string) => Promise<Outcome>;
  links: [string, string][];
  // Opens a page of the site, the gate of the app first where it has one
  open?: (url: string) => void;
};

// The two fields and their button, a member's address or a child's pseudo, named for the phone to fill them in with what it holds for the site, then the pages of the site for who has neither
function Credentials({ label, email = false, enter, links, open = (url) => void openPage(url), ...shared }: CredentialsProps) {
  const { colors, words, fonts, run } = shared;
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const field = [styles.field, fonts.text, { borderColor: colors.main, backgroundColor: colors.field, color: colors.fieldInk }];
  const empty = "" === name.trim() || "" === password;
  const submit = () => {
    if (!empty) {
      run(() => enter(name, password));
    }
  };

  return (
    <View style={styles.form}>
      <Text style={[styles.label, fonts.button, { color: colors.ink }]}>{label}</Text>
      <TextInput
        style={field}
        value={name}
        onChangeText={setName}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={email ? "email" : "username"}
        textContentType="username"
        keyboardType={email ? "email-address" : "default"}
        accessibilityLabel={label}
      />
      <Text style={[styles.label, fonts.button, { color: colors.ink }]}>{words.password}</Text>
      <TextInput
        style={field}
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={submit}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        accessibilityLabel={words.password}
      />
      <Action {...shared} label={words.submit} onPress={submit} off={empty} />
      {links.map(([text, url]) => (
        <Pressable key={text} style={styles.link} onPress={() => open(url)} accessibilityRole="link">
          <Text style={[styles.linkText, fonts.text, { color: colors.ink }]}>{text}</Text>
        </Pressable>
      ))}
    </View>
  );
}

// The plain button of a side, the one chosen filled in
function PlainDoor({ side, label, chosen, onPress, colors, fonts }: DoorProps) {
  const picked = side === chosen;

  return (
    <Pressable
      style={[styles.door, { borderColor: colors.main }, picked && { backgroundColor: colors.main }]}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: picked }}
      testID={`sign-in-${side}`}
    >
      <Text style={[styles.doorText, fonts.title, { color: picked ? colors.onMain : colors.ink }]}>{label}</Text>
    </Pressable>
  );
}

type ActionProps = Pick<Shared, "colors" | "fonts" | "busy"> & { label: string; onPress: () => void; off?: boolean; icon?: string };

// A way in: the site's own in its colour, Google's and Apple's white under their mark as both ask
function Action({ label, onPress, colors, fonts, busy, off = false, icon }: ActionProps) {
  const provider = undefined !== icon;

  return (
    <Pressable
      style={[styles.action, provider ? styles.provider : { backgroundColor: colors.main }, (busy || off) && styles.dim]}
      onPress={onPress}
      disabled={busy || off}
      accessibilityRole="button"
    >
      {provider && <Mark name={icon} />}
      <Text style={[styles.actionText, fonts.button, { color: provider ? "#1f1f1f" : colors.onMain }]}>{label}</Text>
    </Pressable>
  );
}

// The provider's mark, nothing for one this package does not know
function Mark({ name }: { name: string }) {
  if ("apple" === name) {
    return (
      <Svg width={20} height={20} viewBox="0 0 24 24">
        <Path
          fill="#000000"
          d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"
        />
      </Svg>
    );
  }

  return "google" !== name ? null : (
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <Path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <Path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <Path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12, alignSelf: "stretch" },
  doors: { flexDirection: "row", gap: 12 },
  door: { flex: 1, minHeight: 72, borderWidth: 3, borderRadius: 16, alignItems: "center", justifyContent: "center", padding: 12 },
  doorText: { fontSize: 17, textAlign: "center" },
  action: {
    minHeight: 52,
    borderRadius: 14,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  provider: { backgroundColor: "#ffffff", borderWidth: 1, borderColor: "#747775" },
  actionText: { fontSize: 17, flexShrink: 1, textAlign: "center" },
  dim: { opacity: 0.5 },
  or: { fontSize: 15, textAlign: "center" },
  label: { fontSize: 15, marginBottom: -6 },
  field: { minHeight: 52, borderWidth: 2, borderRadius: 14, paddingHorizontal: 14, fontSize: 17 },
  link: { minHeight: 44, justifyContent: "center" },
  linkText: { fontSize: 15, textDecorationLine: "underline" },
  message: { fontSize: 16, lineHeight: 22 },
});
