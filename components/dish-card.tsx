"use client";

import type { FormEvent } from "react";
import type { CategoryId, Dish, Vote, VoteChoice } from "@/lib/types";

import { useState } from "react";
import { CATEGORIES, LIMITS, categoryById } from "@/lib/types";
import { personName } from "@/lib/text";

type DishCardProps = {
  dish: Dish;
  votes: Vote[];
  profiles: ReadonlyMap<string, string>;
  uid: string;
  pending: boolean;
  onVote: (choice: VoteChoice) => Promise<{ ok: boolean; message?: string }>;
  onUpdate: (input: { name: string; description: string; category: CategoryId }) => Promise<{
    ok: boolean;
    message?: string;
  }>;
  onDelete: () => Promise<{ ok: boolean; message?: string }>;
};

export function DishCard({ dish, votes, profiles, uid, pending, onVote, onUpdate, onDelete }: DishCardProps) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(dish.name);
  const [description, setDescription] = useState(dish.description);
  const [category, setCategory] = useState<CategoryId>(dish.category);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const mine = votes.find((vote) => vote.voterId === uid);
  const isAuthor = dish.authorId === uid;
  const canDelete = isAuthor && !dish.hasReceivedVote && dish.voteCount === 0;
  const author = personName(profiles, dish.authorId, dish.authorName);
  const ordered = votes.slice().sort((a, b) => {
    if (a.choice !== b.choice) return a.choice === "yes" ? -1 : 1;
    return personName(profiles, a.voterId, a.voterName).localeCompare(
      personName(profiles, b.voterId, b.voterName),
      "fr",
    );
  });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = await onUpdate({ name, description, category });
    if (!result.ok) {
      setError(result.message ?? "Impossible de modifier.");
      return;
    }
    setError(null);
    setEditing(false);
  }

  return (
    <article className="card" data-testid={`dish-${dish.id}`} data-dish-name={dish.name}>
      <header className="card-head">
        <p className="card-kicker">
          {categoryById(dish.category).emoji} proposé par {author}
          {isAuthor ? " (toi)" : ""}
        </p>
        <h3>{dish.name}</h3>
        {dish.description ? <p className="desc">{dish.description}</p> : null}
      </header>
      <p className="totals" data-testid={`totals-${dish.id}`}>
        {dish.yesCount} j’en veux, {dish.noCount} j’en veux pas
      </p>
      <div className="vote-row">
        <button
          type="button"
          className="vote vote-yes"
          data-testid={`vote-yes-${dish.id}`}
          aria-pressed={mine?.choice === "yes"}
          disabled={pending}
          onClick={() => void onVote("yes")}
        >
          J’en veux
          <span>{dish.yesCount}</span>
        </button>
        <button
          type="button"
          className="vote vote-no"
          data-testid={`vote-no-${dish.id}`}
          aria-pressed={mine?.choice === "no"}
          disabled={pending}
          onClick={() => void onVote("no")}
        >
          J’en veux pas
          <span>{dish.noCount}</span>
        </button>
      </div>
      <details className="who-voted">
        <summary>{votes.length === 0 ? "Personne n’a encore tranché" : `Qui a voté (${votes.length})`}</summary>
        {ordered.length > 0 ? (
          <ul>
            {ordered.map((vote) => {
              const voter = personName(profiles, vote.voterId, vote.voterName);
              return (
                <li key={vote.id}>
                  <span>{voter}{vote.voterId === uid ? " (toi)" : ""}</span>
                  <span>{vote.choice === "yes" ? "j’en veux" : "j’en veux pas"}</span>
                </li>
              );
            })}
          </ul>
        ) : null}
      </details>
      {isAuthor ? (
        <div className="owner-actions">
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setName(dish.name);
              setDescription(dish.description);
              setCategory(dish.category);
              setEditing((value) => !value);
              setError(null);
            }}
          >
            {editing ? "Fermer" : "Modifier"}
          </button>
          {canDelete ? (
            <button
              type="button"
              className="danger"
              data-testid={`delete-${dish.id}`}
              disabled={pending}
              onClick={() => {
                if (!confirmDelete) {
                  setConfirmDelete(true);
                  return;
                }
                void onDelete();
              }}
            >
              {confirmDelete ? "Vraiment jeter ?" : "Retirer"}
            </button>
          ) : (
            <p className="locked">Quelqu’un a voté : ce plat est gravé dans le beurre.</p>
          )}
        </div>
      ) : null}
      {editing ? (
        <form className="edit-form" onSubmit={onSubmit}>
          <label htmlFor={`edit-name-${dish.id}`}>Nom</label>
          <input
            id={`edit-name-${dish.id}`}
            value={name}
            maxLength={LIMITS.dishName}
            onChange={(event) => setName(event.target.value)}
            required
          />
          <label htmlFor={`edit-desc-${dish.id}`}>Description</label>
          <textarea
            id={`edit-desc-${dish.id}`}
            value={description}
            maxLength={LIMITS.description}
            rows={2}
            onChange={(event) => setDescription(event.target.value)}
          />
          <label htmlFor={`edit-cat-${dish.id}`}>Catégorie</label>
          <select
            id={`edit-cat-${dish.id}`}
            value={category}
            onChange={(event) => setCategory(event.target.value as CategoryId)}
          >
            {CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
          <button type="submit" disabled={pending}>
            Enregistrer
          </button>
        </form>
      ) : null}
    </article>
  );
}
