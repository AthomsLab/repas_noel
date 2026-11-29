import Link from "next/link";

export default function NotFound() {
  return (
    <main className="shell">
      <section className="gate">
        <h1>Cette assiette n’existe pas</h1>
        <p>T’as suivi un lien foireux. Reviens à la table.</p>
        <Link href="/">Retour au réveillon</Link>
      </section>
    </main>
  );
}
