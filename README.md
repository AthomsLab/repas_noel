# Le réveillon des affamés

Site privé (lien seulement) pour choisir les plats du repas de Noël. Tout le monde voit tout, vote « j’en veux » ou « j’en veux pas », et un bilan classe les plats.

Auth anonyme Firebase + Firestore, côté navigateur. Projet : `repas-de-noel-a9bd9`, base `(default)`.

## Lancer en local

```bash
npm install
cp .env.example .env.local
npm run dev
```

Remplir `.env.local` avec la config Web du projet Firebase (paramètres du projet → app Web). Ne pas committer `.env.local`.

`npm run build` passe même si ces variables sont absentes. Elles sont copiées dans le JavaScript **au moment du build** : sur Vercel, les ajouter avant de déployer, puis relancer un déploiement.

Émulateur local (optionnel) : dans `.env.local`, `NEXT_PUBLIC_FIREBASE_EMULATOR=true`, puis

```bash
npx firebase-tools emulators:start --only auth,firestore --project demo-repas-noel
```

## Variables

`NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`.

`NEXT_PUBLIC_FIREBASE_EMULATOR` reste vide en production.

## Règles Firestore

Le modèle est commenté en tête de `firestore.rules`. Les déployer à part (ce repo ne le fait pas) :

```bash
npx firebase-tools deploy --only firestore:rules --project repas-de-noel-a9bd9
```

Ça vise la base `(default)`. Aucun index composite : l’app lit les collections entières.

Tester avant, avec Java :

```bash
npm run test:rules
```

## Vie privée

`noindex` (meta + en-tête `X-Robots-Tag`), `robots.txt` en `Disallow: /`, pas de sitemap. N’importe qui avec le lien peut participer : la connexion est anonyme.
