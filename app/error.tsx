"use client";

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorPage({ reset }: ErrorPageProps) {
  return (
    <main className="shell">
      <section className="gate">
        <h1>Le sapin a pris feu</h1>
        <p>Pas pour de vrai. Juste la page.</p>
        <button type="button" onClick={() => reset()}>
          Réessayer
        </button>
      </section>
    </main>
  );
}
