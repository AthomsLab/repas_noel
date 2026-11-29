"use client";

import type { Gag, GagKind } from "@/components/gag-layer";
import type { SoundKind } from "@/lib/sounds";

import { useCallback, useEffect, useRef, useState } from "react";
import { Board } from "@/components/board";
import { GagLayer } from "@/components/gag-layer";
import { Garland } from "@/components/garland";
import { NameGate } from "@/components/name-gate";
import { Ranking } from "@/components/ranking";
import { Snow } from "@/components/snow";
import { TopBar } from "@/components/top-bar";
import { messageForName, messageForSound } from "@/lib/gags";
import { muteAudio, playSound, unlockAudio } from "@/lib/sounds";
import { useBoard } from "@/lib/use-board";
import { useSession } from "@/lib/use-session";

const SOUND: Record<GagKind, SoundKind> = {
  santa: "pop",
  elf: "squeak",
  burp: "burp",
  sprout: "boo",
  pop: "chime",
};

const SOUND_KEY = "repas-noel-sound";
const SOUND_EVENT = "repas-sound";

function subscribeSound(onStoreChange: () => void) {
  window.addEventListener(SOUND_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(SOUND_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function readSound() {
  return window.localStorage.getItem(SOUND_KEY) === "on";
}

export function HomeClient() {
  const { session, saveName } = useSession();
  const [gag, setGag] = useState<Gag | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const gagCount = useRef(0);
  const uid = session.status === "ready" ? session.uid : null;
  const displayName = session.status === "ready" ? session.displayName : null;

  const showGag = useCallback((kind: GagKind, message: string) => {
    gagCount.current += 1;
    setGag({ id: gagCount.current, kind, message });
    playSound(SOUND[kind]);
  }, []);

  const board = useBoard(uid, displayName, showGag);

  useEffect(() => {
    const sync = () => setSoundOn(readSound());
    sync();
    return subscribeSound(sync);
  }, []);

  useEffect(() => {
    if (!gag) return;
    const timeout = window.setTimeout(() => setGag(null), 3600);
    return () => window.clearTimeout(timeout);
  }, [gag]);

  useEffect(() => {
    if (!soundOn) {
      muteAudio();
      return;
    }
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock);
    return () => window.removeEventListener("pointerdown", unlock);
  }, [soundOn]);

  function toggleSound() {
    const enabling = !soundOn;
    window.localStorage.setItem(SOUND_KEY, enabling ? "on" : "off");
    if (enabling) unlockAudio();
    else muteAudio();
    window.dispatchEvent(new Event(SOUND_EVENT));
    showGag(enabling ? "burp" : "pop", messageForSound(enabling));
  }

  return (
    <>
      <a className="skip" href="#table">
        Aller aux plats
      </a>
      <Snow />
      <Garland />
      <GagLayer gag={gag} />
      <div className="shell">
        {session.status === "missing-config" ? (
          <section className="gate">
            <h1>La hotte est vide</h1>
            <p>
              Les variables NEXT_PUBLIC_FIREBASE_* ne sont pas là. Sans elles, même le Père Noël ne trouve pas
              la base.
            </p>
          </section>
        ) : null}
        {session.status === "loading" ? (
          <section className="gate" aria-busy="true">
            <h1>Les lutins comptent les fourchettes…</h1>
          </section>
        ) : null}
        {session.status === "error" ? (
          <section className="gate">
            <h1>Le sapin a un souci</h1>
            <p>{session.message}</p>
            <button type="button" onClick={() => window.location.reload()}>
              Réessayer
            </button>
          </section>
        ) : null}
        {session.status === "needs-name" ? (
          <NameGate
            onSave={async (name) => {
              const result = await saveName(name);
              if (result.ok) showGag("burp", messageForName(result.name));
              return result;
            }}
          />
        ) : null}
        {session.status === "ready" ? (
          <>
            <TopBar
              displayName={session.displayName}
              onRename={async (name) => {
                const result = await saveName(name);
                if (result.ok) showGag("burp", messageForName(result.name));
                return result;
              }}
              onSync={() => void board.sync()}
              syncing={board.syncing}
              soundOn={soundOn}
              onToggleSound={toggleSound}
            />
            {board.banner ? (
              <p className="banner" role="alert">
                {board.banner}
              </p>
            ) : null}
            {!board.loaded ? <p className="loading-line">Les plats arrivent de la cuisine…</p> : null}
            <Board
              dishes={board.dishes}
              votes={board.votes}
              profiles={board.profiles}
              uid={session.uid}
              pendingDishId={board.pendingDishId}
              onAdd={board.addDish}
              onVote={board.vote}
              onUpdate={board.editDish}
              onDelete={board.removeDish}
            />
            <Ranking dishes={board.dishes} />
          </>
        ) : null}
        <footer className="footer">
          Site secret. Si un moteur de recherche t’a mené ici, le lutin SEO a encore bu.
        </footer>
      </div>
    </>
  );
}
