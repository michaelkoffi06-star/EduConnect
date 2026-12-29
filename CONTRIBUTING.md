# Contribuer à EduConnect CI

Guide pour travailler sur le projet aux côtés de Michaël, sous **Windows 11** avec **VS Code**.
Tu peux modifier tout le code. La seule règle de fond : **rien n'arrive sur `main` (donc en ligne)
sans passer par une Pull request relue et fusionnée par Michaël.**

Pour comprendre le projet : [`README.md`](README.md) (vue d'ensemble), [`docs/guide-du-projet.md`](docs/guide-du-projet.md)
(comment tout fonctionne, avec un glossaire), [`docs/documentation.md`](docs/documentation.md) (référence
complète, à lire avant une modification importante) et [`CLAUDE.md`](CLAUDE.md) (règles du projet).

---

## 1. Installer les outils (une seule fois)

| Outil | Où le trouver | Vérifier dans un terminal |
|---|---|---|
| **Git for Windows** | https://git-scm.com/downloads/win | `git --version` |
| **Node.js 26** (version du fichier `.nvmrc`) | https://nodejs.org (version 26) | `node -v` doit afficher `v26…` |
| **Docker Desktop** (il active WSL 2 au besoin) | https://www.docker.com/products/docker-desktop | `docker --version` |

Redémarre VS Code après les installations pour qu'il trouve les nouvelles commandes.

## 2. Récupérer le projet (une seule fois)

Place le projet sur un disque local, **hors de OneDrive** (OneDrive essaie de synchroniser les milliers
de fichiers de `node_modules`) et de préférence pas sur un lecteur réseau (plus lent). Dans le terminal
de VS Code (`Ctrl+ù` ou menu *Terminal → New Terminal*) :

```
cd C:\dev
git clone https://github.com/michaelkoffi06-star/EduConnect.git
cd EduConnect
git config user.name "Ton Nom"
git config user.email "email-de-ton-compte-github@exemple.com"
code .
```

L'email doit être celui de ton compte GitHub : c'est ainsi que GitHub (et Vercel) relient tes commits à toi.

## 3. Faire tourner le site en local (une seule fois, puis 2 commandes à chaque session)

**a) Ton fichier `.env`** (variables d'environnement, jamais commité) :

```
copy .env.example .env
```

Ouvre `.env` dans VS Code et remplis-le :
- `POSTGRES_PASSWORD` : un mot de passe de ton choix pour ta base locale, **repris** dans `DATABASE_URL`
  (à la place de `change-moi`) ;
- `ADMIN_SESSION_SECRET`, `USER_SESSION_SECRET`, `ADMIN_RECOVERY_KEY` : une valeur aléatoire différente
  pour chacun, générée par cette commande (lance-la trois fois) :
  ```
  node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
  ```
- le reste peut rester vide : les emails et les envois de fichiers ne marcheront pas en local, tout le
  reste si. Si tu dois travailler sur les envois de fichiers, demande à Michaël une clé R2 de test.

Les vraies clés du site en ligne (base Neon, R2, Resend) ne se partagent pas : tu n'en as pas besoin
pour développer.

**b) La base de données locale** (Docker Desktop doit être lancé) :

```
docker compose up -d
npm install
npx prisma db push
npx prisma generate
```

- `docker compose up -d` crée et démarre la base PostgreSQL `tutoring_postgres` (fichier `docker-compose.yml`) ;
- `npm install` installe les dépendances (dossier `node_modules`) ;
- `npx prisma db push` crée les tables d'après `prisma/schema.prisma` ;
- `npx prisma generate` prépare le code qui permet au site de parler à la base.

**c) Lancer le site** :

```
npm run dev
```

puis ouvrir http://localhost:3000. **Les fois suivantes**, il suffit de lancer Docker Desktop puis
`docker start tutoring_postgres` et `npm run dev`.

**d) Un compte admin local** (pour `/bleSseD`) : le script `create-admin-user.js` n'est pas dans le
dépôt ; Michaël te l'envoie à part. Place-le à la racine du projet, puis :

```
node --env-file=.env create-admin-user.js <identifiant> <mot_de_passe_12_caracteres_min> SUPER_ADMIN
```

---

## 4. Travailler : une branche, des commits, une Pull request

**Avant chaque nouvelle tâche**, repartir de `main` à jour :

```
git checkout main
git pull
git checkout -b nom-de-la-tache
```

Nom de branche : quelques mots en minuscules séparés par des tirets (`correction-menu-mobile`,
`page-contact`…).

**Pendant le travail**, enregistrer régulièrement :

```
git status
git add .
git commit -m "Ce qui a changé, en français"
```

`git status` liste les fichiers modifiés : vérifie qu'il n'y a pas de fichier inattendu avant le `git add .`.

**Avant d'envoyer**, vérifier que le site compile (c'est ce que fera Vercel en ligne) :

```
npx tsc --noEmit
npm run build
```

**Envoyer la branche puis ouvrir la Pull request** :

```
git push -u origin nom-de-la-tache
```

Sur la page GitHub du dépôt, bouton **Compare & pull request** (ou *Pull requests → New pull request*,
base `main` ← compare ta branche). Dans la description : **ce que tu as changé et pourquoi**, et
comment le tester. La vérification automatique (CI) se lance sur la PR : une coche verte veut dire que
le site compile.

**Après la relecture** : si Michaël demande des corrections, fais-les **sur la même branche**, puis
`git add .`, `git commit`, `git push` : la PR se met à jour toute seule. Une fois la PR fusionnée :

```
git checkout main
git pull
git branch -d nom-de-la-tache
```

Si `main` a changé pendant que ta PR était ouverte, GitHub propose **Update branch** dans la PR (ou, sur
ta branche : `git pull origin main`).

---

## 5. Règles du projet

- **Tu peux tout modifier**, mais seul Michaël fusionne dans `main` : `main` est mise en ligne
  automatiquement à chaque changement. Un `git push` direct sur `main` est refusé par GitHub.
- **Base de données** : le schéma (`prisma/schema.prisma`) s'applique avec `npx prisma db push`, **jamais**
  `prisma migrate` (il proposerait d'effacer la base). Après un changement de schéma :
  `npx prisma db push` puis `npx prisma generate`. **Signale-le dans la PR** : Michaël doit pousser le
  schéma sur la base en ligne avant de fusionner, sinon le site plante.
- **Secrets** : ne jamais committer `.env`, ni mettre une clé ou un mot de passe dans le code ou dans
  `.github/workflows/`. Si tu vois un secret en clair quelque part, préviens Michaël pour qu'il le change.
- **Langue** : messages de commit, commentaires et textes en **français** ; noms de variables, fonctions
  et fichiers en **anglais**, comme dans le code existant.
- **Sécurité** : la section *Sécurité* de [`CLAUDE.md`](CLAUDE.md) liste les règles à respecter (routes
  admin, comptes, envois de fichiers, emails). Les relire avant de toucher à une route API.
- **Documentation** : une fonctionnalité nouvelle s'accompagne d'une mise à jour de
  `docs/documentation.md` (voir les sections existantes).
- `npm run lint` affiche beaucoup d'erreurs anciennes : ce n'est pas bloquant, pas besoin de tout corriger.

## 6. Dépannage

- `next dev` répond 404 sur les routes API après un changement de branche : supprimer le dossier `.next`
  (`rmdir /s /q .next` dans cmd) puis relancer `npm run dev`.
- `docker compose up -d` dit « Définir POSTGRES_PASSWORD » : la ligne manque dans ton `.env`.
- `git push` refusé avec `403` : accepte d'abord l'invitation au dépôt (email de GitHub).
- Une fenêtre de connexion GitHub s'ouvre au premier `git push` : c'est normal, connecte-toi.

## 7. Avec Claude Code (facultatif)

Le dépôt contient les consignes (`CLAUDE.md`) et les autorisations (`.claude/settings.json`) que Claude
Code lit tout seul : lance `claude` à la racine du projet. Claude Code peut modifier les fichiers et
lancer les vérifications, mais ne pousse jamais : c'est toi qui fais `git push`.
