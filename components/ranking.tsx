import type { Dish } from "@/lib/types";

import { categoryById } from "@/lib/types";

function rankDishes(dishes: Dish[]): Dish[] {
  return dishes.slice().sort(
    (a, b) => b.yesCount - a.yesCount || a.noCount - b.noCount || a.name.localeCompare(b.name, "fr"),
  );
}

function medal(index: number, yesCount: number): string {
  if (yesCount <= 0) return "🥄";
  if (index === 0) return "🥇";
  if (index === 1) return "🥈";
  if (index === 2) return "🥉";
  return "🍽️";
}

function caption(index: number, dish: Dish, dishes: Dish[]): string | null {
  if (dish.yesCount <= 0) return null;
  if (index === 0) return "Boudin d’or";
  if (index === 1) return "Boudin d’argent";
  if (index === 2) return "Mandarine de bronze";
  const max = dishes[0]?.yesCount ?? 0;
  const isLast = index === dishes.length - 1;
  if (isLast && dish.yesCount < max) return "Pour le chat";
  return null;
}

export function Ranking({ dishes }: { dishes: Dish[] }) {
  const ranked = rankDishes(dishes);
  const maxYes = Math.max(1, ...ranked.map((dish) => dish.yesCount));

  return (
    <section id="verdict" className="verdict" data-testid="verdict">
      <p className="eyebrow">Le bilan</p>
      <h2>Le verdict des estomacs</h2>
      {ranked.length === 0 ? (
        <p>La table est vide. On commande des pizzas et on assume.</p>
      ) : (
        <ol className="rank-list">
          {ranked.map((dish, index) => {
            const tied = index > 0 && dish.yesCount === ranked[index - 1]?.yesCount && dish.yesCount > 0;
            const label = caption(index, dish, ranked);
            return (
              <li key={dish.id}>
                <div className="rank-top">
                  <span aria-hidden="true">{medal(index, dish.yesCount)}</span>
                  <strong>{dish.name}</strong>
                  <span className="rank-score">{dish.yesCount} oui</span>
                </div>
                <p className="rank-meta">
                  {categoryById(dish.category).label}
                  {label ? ` · ${label}` : ""}
                  {tied ? " · ex aequo" : ""}
                  {dish.noCount > 0 ? ` · ${dish.noCount} non` : ""}
                </p>
                <div className="bar" aria-hidden="true">
                  <span style={{ width: `${Math.round((dish.yesCount / maxYes) * 100)}%` }} />
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
