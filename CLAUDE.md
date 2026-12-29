# EduConnect CI — consignes pour Claude

Plateforme de mise en relation familles ↔ instructeurs (Abidjan, Côte d'Ivoire), en ligne sur
https://educonnect-ci.org. Fondateur et développeur principal : Michaël Koffi, rejoint par un
collaborateur (décembre 2026) qui travaille sous Windows 11 avec VS Code. Guide du collaborateur :
[`CONTRIBUTING.md`](CONTRIBUTING.md).

**Documentation complète et à jour : [`docs/documentation.md`](docs/documentation.md)** — la lire avant
toute modification importante (architecture, modèle de données, choix passés, pièges déjà rencontrés).

## Façon de travailler

- Réponses, commentaires dans le code et messages de commit en **français** ; les noms de code
  (variables, fonctions, fichiers) restent en **anglais**, comme dans le code existant.
- Michaël apprend en construisant : **expliquer clairement** chaque changement (quoi, pourquoi, quels
  fichiers), en termes simples, et définir tout terme technique nouveau. Le guide pédagogique du
  projet est `docs/guide-du-projet.md`.
- **Deux personnes, un seul relecteur** : le collaborateur peut modifier tout le code (pages, API,
  schéma, sécurité) sur ses branches, qu'il pousse lui-même puis propose par **Pull request**. **Seul
  Michaël** relit, approuve et fusionne dans `main` (donc met en ligne), et seul lui pousse le schéma sur
  Neon. GitHub l'impose : règle (ruleset) sur `main`, PR obligatoire avec 1 approbation, Michaël exempté.
- **Ne jamais pousser sur GitHub** (`git push`) à la place d'un humain : chacun pousse ses branches
  lui-même. Michaël fusionne ses propres branches dans `main` en `--ff-only`.
- **Dans Claude Code** (PC Ubuntu de Michaël ou PC Windows du collaborateur) : Claude peut lire et
  modifier les fichiers et lancer les vérifications (`npx tsc --noEmit`, `npm run build`, `git status`,
  `git diff`) ; chaque commande qui modifie quelque chose est soumise à l'accord de la personne. Les
  interdits (`git push`, `prisma migrate`, lecture de `.env`) sont aussi posés dans `.claude/settings.json`.
  Sous Windows, le terminal de VS Code est `cmd` ou PowerShell : donner les commandes dans cette syntaxe.
- **Ailleurs (claude.ai)** : Michaël lance lui-même les commandes : donner un patch et des commandes
  **prêtes à coller**, étape par étape, et lui demander la sortie du terminal quand il faut vérifier.
- Anglais technique : le plan de développement (progression des chapitres, application mobile, version
  pro de février 2027) est dans le skill personnel `technical-english-manuals`
  (`references/plan-de-developpement.md`), hors dépôt car le dépôt est public.
- Une **branche** par fonctionnalité conséquente (`git checkout -b <nom>`) : `main` est déployée
  automatiquement en production par Vercel à chaque push.
- Après chaque fonctionnalité livrée : mettre à jour `docs/documentation.md` (nouvelle section §7…,
  §3 structure, §4 modèle de données, §8 historique, §9 fonctionnalités à développer). Les récits
  d'incidents vont dans la doc ; ici, seulement la règle et sa raison.

## Stack

Node 26 LTS (`.nvmrc`, `engines`) · Next.js 16 (App Router, Turbopack) + TypeScript + Tailwind CSS v4 · Prisma 7 (adaptateur `pg`) ·
PostgreSQL (Docker `tutoring_postgres` en local, Neon en production) · Cloudflare R2 (fichiers) ·
Resend (emails) · Vercel (hébergement).

## Commandes

```bash
docker start tutoring_postgres   # base locale
npm run dev                      # http://localhost:3000 (téléphone : adresse « Network »)
npx prisma db push               # applique le schéma sur la base locale

# Vérification avant chaque push, dans cet ordre :
npx tsc --noEmit
npm run build                    # prisma generate && next build
```

`npm run lint` remonte de nombreuses erreurs déjà présentes (`any`, setState dans un effet) : non
bloquant (`next build` ne lance pas le lint), ne pas chercher à tout corriger au passage.

## Base de données

- Le schéma s'applique avec **`prisma db push`, jamais `prisma migrate`** : le dossier
  `prisma/migrations` est un reste du début du projet, une commande `migrate` proposerait de
  réinitialiser la base.
- Prisma 7 : `db push` ne régénère **pas** le client. Après un changement de schéma, lancer
  `npx prisma generate` avant `npx tsc --noEmit`, sinon tsc signale les nouveaux champs comme inexistants.
- **Schéma modifié ⇒ le pousser sur Neon AVANT de fusionner dans `main`**, sinon la production plante :
  `DATABASE_URL="<url directe Neon, sans -pooler>" npx prisma db push`. Neon peut répondre `P1001`
  quand il se réveille : relancer.

## Sécurité

- **Ne jamais afficher ni committer de secret** (`.env`, URL Neon avec mot de passe, `ADMIN_SESSION_SECRET`,
  `USER_SESSION_SECRET`, `ADMIN_RECOVERY_KEY`, clés R2/Resend). Si un secret apparaît en clair, le
  signaler pour qu'il soit changé.
- `create-admin-user.js` reste **local et non commité** (dans `.gitignore`).
- Chacun a son **propre `.env` local** (modèle : `.env.example`, sans aucune vraie valeur) : les secrets de
  production (Neon, R2, Resend, sessions) ne se partagent pas, même entre collaborateurs.
- **CI** (`.github/workflows/ci.yml`) : jamais de secret réel. Toute personne qui peut pousser une branche
  peut modifier ce fichier et lire ce qu'il reçoit ; la CI utilise une base PostgreSQL jetable et des
  valeurs factices.
- **Admin** : toute route `/api/bleSseD/**` commence par `requireRole(request, [...])`
  (`src/lib/admin-permissions.ts`). Le middleware (`src/middleware.ts`) protège `/bleSseD`, `/pedagogie`,
  `/administratif` et transmet le rôle via l'en-tête `x-admin-role`. Rôles : `SUPER_ADMIN`,
  `PEDAGOGIE`, `ADMINISTRATIF`.
- **Comptes du site** (élèves, parents, instructeurs) : session **séparée** de l'admin (cookie
  `user_session`, `src/lib/user-auth.ts`, pages `/mon-compte` et `/espace-instructeur` protégées par le
  middleware). Toute route réservée commence par `getCurrentUser(request)` (`src/lib/user-session.ts`),
  plus `isApprovedInstructor()` pour le marché et la salle des profs. `USER_SESSION_SECRET` est
  optionnel (repli sur `ADMIN_SESSION_SECRET`) mais à définir à part en production.
- Corrigés : bucket R2 **privé**, servis uniquement par URL signée aux comptes connectés (§7quindecies).
- `requireRole` est **asynchrone** (relit le compte et sa `sessionVersion` en base) : toujours
  `const denied = await requireRole(request, [...])`. Changement de mot de passe ou de rôle ⇒
  incrémenter `sessionVersion` (admin et comptes) pour déconnecter les sessions ouvertes.
- Route **publique** qui écrit en base, envoie un email ou délivre une URL d'envoi de fichier :
  `rateLimit()` (`src/lib/rate-limit.ts`) et longueurs maximales sur les champs.
- Tout texte saisi par un utilisateur inséré dans un email passe par `escapeHtml()`
  (`src/lib/user-emails.ts`) ; les liens d'email utilisent `siteOrigin()` (`src/lib/site.ts`).
- URL d'envoi de fichier publique : vérifier que la cible n'appartient pas à un objet existant,
  signer la taille (`ContentLength`) et la revérifier à la finalisation (`objectSize()`).
- Réponses d'erreur : jamais de `error.message` renvoyé au navigateur (seulement `console.error`).
- `editToken` (lien `/modifier-profil`) : jamais renvoyé à l'équipe admin (`omit: { editToken: true }`) ;
  seul l'instructeur le reçoit (email, « Mon compte »).
- Limites de tentatives : `startAttempt()` / `rateLimit()` (enregistrer **puis** compter), jamais un
  `count` suivi d'un `create`. Mot de passe d'un compte admin : `adminPasswordError()` (12 car. min.).
- Audits de sécurité et corrections : §7sedecies (octobre 2026), §7quatervicies (administration, novembre 2026).
  Envoi de fichier par l'équipe : mêmes règles que les envois publics (taille signée et revérifiée).

## Architecture et conventions

- Uploads : jamais de fichier dans le corps d'une requête API (limite Vercel 4,5 Mo) — le navigateur
  envoie directement vers R2 via une URL présignée, l'API ne reçoit que des métadonnées (§7septies).
- Pages publiques interactives : `page.tsx` (serveur, métadonnées SEO) + `<Nom>Client.tsx` (client).
- `next/image` : toute qualité utilisée (`quality={…}`) doit figurer dans `images.qualities` de
  `next.config.ts` — sinon Next.js 16 répond 400 et l'image ne s'affiche pas.
- Chapitres d'anglais technique (`public/lecons/chapitre-0N/index.html`) : chaque nouveau chapitre reprend
  le script de progression et ses marqueurs (`ec-score`, `data-can`, `data-chapter-message`) et s'ajoute à
  `CHAPTERS` de `src/lib/english-chapters.ts` (§7duovicies).
- Bibliothèque v2 (étagère + classeur, lecture PDF via PDF.js depuis un CDN) : §7quaterdecies.
  Comptes, corrigés, marché des instructeurs et forum : §7quindecies.

## Design (choix de Michaël)

- Pages comptes/forum/espace instructeur : composants communs dans `src/components/compte/ui.tsx`,
  fonds photo Unsplash dans `public/images/comptes/` (crédits en §7quindecies).
- **Photos de fond immobiles** (ni zoom ni glissement), **cartes flottantes droites**, accueil compris (`animate-float-y`,
  sans rotation), fondu entre les pages via `src/components/PageTransition.tsx`.
- Couleurs : jetons `navy-*`, `gold-*`, `cream-50`, `line` dans `@theme` de `globals.css` (§7tervicies). Texte
  doré sur fond clair en `gold-700`, jamais `#c9951a` (contraste 2,7, illisible) ; texte sur bouton doré en `navy-900`.
- Ne jamais laisser de `filter`/`transform` actif en permanence sur un conteneur de page (même
  `blur(0px)`) : ça dérègle les éléments `position: fixed` et `backdrop-blur` à l'intérieur — revenir
  à `none` au repos.

## Dépannage

- `next dev` répond 404 sur toutes les routes API (souvent après un changement de branche) :
  `rm -rf .next` puis relancer.
- Sur téléphone, page affichée mais sans JavaScript (menu inactif, contenus absents) : l'adresse du PC
  doit être couverte par `allowedDevOrigins` dans `next.config.ts`.
- Envoi de fichier en échec avec « NetworkError » : le site est ouvert sur une adresse `…vercel.app` (ou
  l'adresse réseau du PC) que la règle CORS de R2 n'autorise pas. Travailler sur `https://educonnect-ci.org`
  (ou `localhost:3000` en local), §7septies.
- Après un push sur `main`, vérifier dans Vercel que le déploiement marqué **Production** est bien
  celui du dernier commit (un ancien déploiement peut y rester).
