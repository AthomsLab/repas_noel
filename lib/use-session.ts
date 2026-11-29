"use client";

import type { SaveNameResult } from "@/lib/types";

import { useCallback, useEffect, useState } from "react";
import { onAuthStateChanged, browserLocalPersistence, setPersistence, signInAnonymously } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { frenchAuthError, frenchError } from "@/lib/errors";
import { getFirebase, readFirebaseConfig } from "@/lib/firebase";
import { createProfile, updateProfile } from "@/lib/meal";
import { cleanPersonName } from "@/lib/text";

export type SessionState =
  | { status: "loading" }
  | { status: "missing-config" }
  | { status: "error"; message: string }
  | { status: "needs-name"; uid: string }
  | { status: "ready"; uid: string; displayName: string };

export function useSession(): {
  session: SessionState;
  saveName: (raw: string) => Promise<SaveNameResult>;
} {
  const configReady = readFirebaseConfig() !== null;
  const [session, setSession] = useState<SessionState>(
    configReady ? { status: "loading" } : { status: "missing-config" },
  );

  useEffect(() => {
    if (!configReady) return;
    let cancelled = false;
    let authUnsub: (() => void) | undefined;
    let profileUnsub: (() => void) | undefined;
    const services = getFirebase();
    if (!services) return;

    void (async () => {
      try {
        await setPersistence(services.auth, browserLocalPersistence);
      } catch (error) {
        console.debug("[Auth]", { error });
      }
      if (cancelled) return;
      let signingIn = false;
      authUnsub = onAuthStateChanged(services.auth, (user) => {
        profileUnsub?.();
        profileUnsub = undefined;
        if (!user) {
          console.debug("[Auth]", { uid: null });
          if (signingIn) return;
          signingIn = true;
          void signInAnonymously(services.auth).catch((error: unknown) => {
            signingIn = false;
            console.debug("[Auth]", { error });
            if (!cancelled) setSession({ status: "error", message: frenchAuthError(error) });
          });
          return;
        }
        console.debug("[Auth]", { uid: user.uid });
        profileUnsub = onSnapshot(
          doc(services.db, "profiles", user.uid),
          (snap) => {
            if (cancelled) return;
            const displayName = snap.exists() ? String(snap.data().displayName ?? "") : "";
            console.debug("[Profil]", { uid: user.uid, hasName: displayName.length > 0 });
            if (!displayName) setSession({ status: "needs-name", uid: user.uid });
            else setSession({ status: "ready", uid: user.uid, displayName });
          },
          (error) => {
            console.debug("[Profil]", { error });
            if (!cancelled) setSession({ status: "error", message: frenchError(error) });
          },
        );
      });
    })();

    return () => {
      cancelled = true;
      authUnsub?.();
      profileUnsub?.();
    };
  }, [configReady]);

  const saveName = useCallback(
    async (raw: string): Promise<SaveNameResult> => {
      const cleaned = cleanPersonName(raw);
      if (!cleaned) {
        return { ok: false, message: "Entre un prénom, un vrai, pas trois espaces." };
      }
      if (session.status !== "needs-name" && session.status !== "ready") {
        return { ok: false, message: "Pas encore connecté." };
      }
      const services = getFirebase();
      if (!services) return { ok: false, message: "Firebase n’est pas configuré." };
      try {
        if (session.status === "needs-name") {
          await createProfile(services.db, session.uid, cleaned);
        } else {
          await updateProfile(services.db, session.uid, cleaned);
        }
        console.debug("[Profil]", { uid: session.uid, saved: true });
        return { ok: true, name: cleaned };
      } catch (error) {
        console.debug("[Profil]", { error });
        return { ok: false, message: frenchError(error) };
      }
    },
    [session],
  );

  return { session, saveName };
}
