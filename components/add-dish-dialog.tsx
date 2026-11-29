"use client";

import type { FormEvent } from "react";
import type { CategoryId } from "@/lib/types";

import { useEffect, useRef, useState } from "react";
import { LIMITS, categoryById } from "@/lib/types";

type AddDishDialogProps = {
  category: CategoryId | null;
  onClose: () => void;
  onSubmit: (input: { name: string; description: string; category: CategoryId }) => Promise<{
    ok: boolean;
    message?: string;
  }>;
};

export function AddDishDialog({ category, onClose, onSubmit }: AddDishDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (category && !dialog.open) {
      setName("");
      setDescription("");
      setError(null);
      dialog.showModal();
    }
    if (!category && dialog.open) dialog.close();
  }, [category]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!category) return;
    setSaving(true);
    const result = await onSubmit({ name, description, category });
    setSaving(false);
    if (!result.ok) {
      setError(result.message ?? "Impossible d’ajouter.");
      return;
    }
    onClose();
  }

  const meta = category ? categoryById(category) : null;

  return (
    <dialog
      ref={dialogRef}
      className="sheet"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form onSubmit={handleSubmit}>
        <p className="eyebrow">{meta ? `${meta.emoji} ${meta.label}` : "Plat"}</p>
        <h2>Poser un truc sur la table</h2>
        <label htmlFor="dish-name">Nom du plat</label>
        <input
          id="dish-name"
          data-testid="dish-name-input"
          value={name}
          maxLength={LIMITS.dishName}
          enterKeyHint="next"
          onChange={(event) => setName(event.target.value)}
          required
        />
        <label htmlFor="dish-description">
          Petite description <span className="optional">(optionnel, {description.length}/{LIMITS.description})</span>
        </label>
        <textarea
          id="dish-description"
          data-testid="dish-description-input"
          value={description}
          maxLength={LIMITS.description}
          rows={3}
          onChange={(event) => setDescription(event.target.value)}
        />
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="sheet-actions">
          <button type="button" className="ghost" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" data-testid="dish-submit" disabled={saving}>
            {saving ? "Ça arrive…" : "Poser ça"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
