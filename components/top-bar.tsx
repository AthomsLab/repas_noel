"use client";

import type { FormEvent } from "react";
import type { SaveNameResult } from "@/lib/types";

import { useState } from "react";
import { LIMITS } from "@/lib/types";

type TopBarProps = {
  displayName: string;
  onRename: (name: string) => Promise<SaveNameResult>;
  onSync: () => void;
  syncing: boolean;
  soundOn: boolean;
  onToggleSound: () => void;
};

export function TopBar({ displayName, onRename, onSync, syncing, soundOn, onToggleSound }: TopBarProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(displayName);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const result = await onRename(draft);
    setSaving(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setError(null);
    setEditing(false);
  }

  return (
    <header className="topbar">
      <div className="brand-row">
        <p className="brand">🎄 Le réveillon des affamés</p>
        <p className="live">
          <span className="live-dot" aria-hidden="true" />
          en direct
        </p>
      </div>
      <div className="toolbar">
        {editing ? (
          <form className="rename" onSubmit={onSubmit}>
            <label className="sr-only" htmlFor="rename-name">
              Nouveau prénom
            </label>
            <input
              id="rename-name"
              value={draft}
              maxLength={LIMITS.personName}
              onChange={(event) => setDraft(event.target.value)}
            />
            <button type="submit" disabled={saving}>
              OK
            </button>
            <button
              type="button"
              className="ghost"
              onClick={() => {
                setEditing(false);
                setDraft(displayName);
                setError(null);
              }}
            >
              Annuler
            </button>
          </form>
        ) : (
          <button
            type="button"
            className="who"
            onClick={() => {
              setDraft(displayName);
              setEditing(true);
            }}
          >
            {displayName}
          </button>
        )}
        <button
          type="button"
          className="tool"
          aria-pressed={soundOn}
          onClick={onToggleSound}
        >
          {soundOn ? "Sons allumés" : "Sons coupés"}
        </button>
        <button
          type="button"
          className="tool sync"
          data-testid="sync"
          onClick={onSync}
          aria-busy={syncing}
          disabled={syncing}
        >
          {syncing ? "Ça tourne…" : "Synchroniser"}
        </button>
      </div>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <p className="tagline">Vote tes plats. Juge ceux des autres. On mangera quand même.</p>
    </header>
  );
}
