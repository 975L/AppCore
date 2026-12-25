import * as SecureStore from "expo-secure-store";

import { createStore } from "./store.ts";

// The account a phone is connected to: the token the site handed the app (ConfigBundle, AppLoginController, or AppConnectController through the browser) and whose account it opens. An app adds its own fields
export type Account = { token: string; identifier: string };

// How a call is made: with a token just traded instead of the kept one, as the account alone, without the scope chosen (a token traded or revoked belongs to the account), for another scope than the one chosen, or given longer than the usual 15 s to answer
export type CallOptions = { token?: string; asAccount?: boolean; scope?: string; timeout?: number };

// What an account reads on this phone when it holds several, a family or a child for instance: the keystore's key it is kept under, the header naming it to the site, the one a session starts with, and what the app forgets when none is chosen any more
export type Scope<S extends Account> = {
  key: string;
  header: string;
  startsWith?: (account: S) => string | null;
  onClear?: () => void;
};

export type SessionOptions<S extends Account> = {
  siteUrl: string;
  // The language the site answers in, waited for when the phone still has to say it; without it, the site chooses
  language?: () => string | Promise<string>;
  scope?: Scope<S>;
};

const sessionKey = "session";

// Reads, writes or forgets a value of the keystore, a phone refusing it changing nothing to what the app holds in memory
const keep = (key: string, value: string | null): Promise<void> =>
  (null === value ? SecureStore.deleteItemAsync(key) : SecureStore.setItemAsync(key, value)).catch(() => {});

// The body as it leaves the phone, raw bytes or JSON, with its type
function pack(body?: object | Uint8Array<ArrayBuffer>): { body?: BodyInit; type: Record<string, string> } {
  if (undefined === body) {
    return { type: {} };
  }

  return body instanceof Uint8Array
    ? { body, type: { "Content-Type": "application/octet-stream" } }
    : { body: JSON.stringify(body), type: { "Content-Type": "application/json" } };
}

// The session of an app: whose account the phone is connected to, kept in its keystore and never in plain storage, and the calls made to the site in its name. Created once, by the app's own session module
export function createSession<S extends Account = Account>({ siteUrl, language, scope }: SessionOptions<S>) {
  const session = createStore<S | null>(null);
  const chosen = createStore<string | null>(null);

  // Read once when the app starts; every call to the site waits for it
  const loaded: Promise<void> = Promise.all([
    SecureStore.getItemAsync(sessionKey).then((stored) => {
      if (null !== stored) {
        session.set(JSON.parse(stored) as S);
      }
    }),
    undefined === scope ? null : SecureStore.getItemAsync(scope.key).then((stored) => chosen.set(stored)),
  ])
    .then(() => {})
    .catch(() => {});

  // Chooses what the account reads on this phone, or nothing any more
  async function chooseScope(value: string | null): Promise<void> {
    if (undefined === scope) {
      return;
    }
    chosen.set(value);
    if (null === value) {
      scope.onClear?.();
    }
    await keep(scope.key, value);
  }

  // Connects the phone to an account, for good: it survives the app being closed. What was read before belonged to whoever was connected then, so it is chosen again
  async function openSession(next: S): Promise<void> {
    await SecureStore.setItemAsync(sessionKey, JSON.stringify(next));
    session.set(next);
    await chooseScope(scope?.startsWith?.(next) ?? null);
  }

  // Forgets the account on this phone and what it read. The token itself is revoked by whoever calls (see account.ts)
  async function closeSession(): Promise<void> {
    session.set(null);
    await Promise.all([keep(sessionKey, null), chooseScope(null)]);
  }

  // The account this phone is connected to, once read from the keystore
  async function currentSession(): Promise<S | null> {
    await loaded;

    return session.get();
  }

  // What the account reads on this phone, once read from the keystore
  async function currentScope(): Promise<string | null> {
    await loaded;

    return chosen.get();
  }

  // Whose call it is, and for which scope: a visitor reads none, nor does the account asking for itself
  async function identify(options: CallOptions): Promise<Record<string, string>> {
    const bearer = options.token ?? (await currentSession())?.token;
    if (undefined === bearer) {
      return {};
    }
    const value = undefined === scope || true === options.asAccount ? null : (options.scope ?? (await currentScope()));

    return {
      Authorization: `Bearer ${bearer}`,
      ...(undefined === scope || null === value ? {} : { [scope.header]: value }),
    };
  }

  // Calls the site's app routes, as the connected account when there is one. Throws when the site cannot be reached
  async function call(
    path: string,
    method: "GET" | "POST" | "PUT" | "DELETE",
    body?: object | Uint8Array<ArrayBuffer>,
    options: CallOptions = {},
  ): Promise<Response> {
    const spoken = await language?.();
    const packed = pack(body);

    return fetch(`${siteUrl}/app/api${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(undefined === spoken ? {} : { "Accept-Language": spoken }),
        ...packed.type,
        ...(await identify(options)),
      },
      body: packed.body,
      // A site that takes the call without ever answering counts as one that cannot be reached
      signal: AbortSignal.timeout(options.timeout ?? 15000),
    });
  }

  return {
    siteUrl,
    call,
    openSession,
    closeSession,
    currentSession,
    chooseScope,
    currentScope,
    // What is known at this moment, without waiting for the keystore
    account: session.get,
    scope: chosen.get,
    // The same, for a screen to follow them
    useSession: session.use,
    useScope: chosen.use,
  };
}

export type SessionOf<S extends Account = Account> = ReturnType<typeof createSession<S>>;
