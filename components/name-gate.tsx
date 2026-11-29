"use client";

import type { FormEvent } from "react";
import type { SaveNameResult } from "@/lib/types";

import { useState } from "react";
import { LIMITS } from "@/lib/types";

export function NameGate({ onSave }: { onSave: (name: string) => Promise<SaveNameResult> }) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const result = await onSave(name);
    if (!result.ok) setError(result.message);
    setSaving(false);
  }

  return (
    <section className="gate">
      <p className="eyebrow">Première visite, première bouchée</p>
      <h1>C’est qui ?</h1>
      <p>On va pas voter anonyme comme des lâches. Un prénom, et la table s’ouvre.</p>
      <form onSubmit={onSubmit}>
        <label htmlFor="display-name">Ton prénom</label>
        <input
          id="display-name"
          data-testid="name-input"
          value={name}
          maxLength={LIMITS.personName}
          autoComplete="given-name"
          enterKeyHint="done"
          onChange={(event) => setName(event.target.value)}
          required
        />
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" data-testid="name-submit" disabled={saving}>
          {saving ? "Le renne signe…" : "Je m’assois"}
        </button>
      </form>
    </section>
  );
}
