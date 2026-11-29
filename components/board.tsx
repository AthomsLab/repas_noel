"use client";

import type { CategoryId, Dish, Vote, VoteChoice } from "@/lib/types";

import { useState } from "react";
import { AddDishDialog } from "@/components/add-dish-dialog";
import { DishCard } from "@/components/dish-card";
import { CATEGORIES } from "@/lib/types";

type Result = { ok: boolean; message?: string };

type BoardProps = {
  dishes: Dish[];
  votes: Vote[];
  profiles: ReadonlyMap<string, string>;
  uid: string;
  pendingDishId: string | null;
  onAdd: (input: { name: string; description: string; category: CategoryId }) => Promise<Result>;
  onVote: (dishId: string, choice: VoteChoice) => Promise<Result>;
  onUpdate: (
    dishId: string,
    input: { name: string; description: string; category: CategoryId },
  ) => Promise<Result>;
  onDelete: (dishId: string) => Promise<Result>;
};

export function Board({
  dishes,
  votes,
  profiles,
  uid,
  pendingDishId,
  onAdd,
  onVote,
  onUpdate,
  onDelete,
}: BoardProps) {
  const [openCategory, setOpenCategory] = useState<CategoryId | null>(null);
  const sorted = dishes.slice().sort(
    (a, b) => a.createdAtMs - b.createdAtMs || a.name.localeCompare(b.name, "fr"),
  );

  return (
    <main id="table">
      <nav className="chips" aria-label="Catégories">
        {CATEGORIES.map((category) => (
          <a key={category.id} href={`#cat-${category.id}`}>
            {category.emoji} {category.label}
          </a>
        ))}
        <a href="#verdict">Verdict</a>
      </nav>
      {CATEGORIES.map((category) => {
        const items = sorted.filter((dish) => dish.category === category.id);
        return (
          <section key={category.id} id={`cat-${category.id}`} className="category">
            <div className="category-head">
              <div>
                <h2>
                  {category.emoji} {category.label}
                  <span>{items.length}</span>
                </h2>
                <p>{category.hint}</p>
              </div>
              <button
                type="button"
                className="add"
                data-testid={`add-${category.id}`}
                aria-label={`Ajouter dans ${category.label}`}
                onClick={() => setOpenCategory(category.id)}
              >
                +
              </button>
            </div>
            {items.length === 0 ? (
              <p className="empty">Rien ici. Le vide intersidéral, version sauce.</p>
            ) : (
              <div className="stack">
                {items.map((dish) => (
                  <DishCard
                    key={dish.id}
                    dish={dish}
                    votes={votes.filter((vote) => vote.dishId === dish.id)}
                    profiles={profiles}
                    uid={uid}
                    pending={pendingDishId === dish.id}
                    onVote={(choice) => onVote(dish.id, choice)}
                    onUpdate={(input) => onUpdate(dish.id, input)}
                    onDelete={() => onDelete(dish.id)}
                  />
                ))}
              </div>
            )}
          </section>
        );
      })}
      <AddDishDialog category={openCategory} onClose={() => setOpenCategory(null)} onSubmit={onAdd} />
    </main>
  );
}
