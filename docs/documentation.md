# EduConnect — Documentation projet

**Plateforme de mise en relation entre familles et instructeurs particuliers, en Côte d'Ivoire.**

---

## 1. Présentation

EduConnect connecte les élèves du système scolaire (collège à terminale) avec des instructeurs qualifiés, pour du soutien scolaire à domicile ou en ligne.

**Point clé du modèle** : les parents/élèves ne contactent **jamais directement** un instructeur. Toute demande passe par l'équipe EduConnect, qui fait l'intermédiaire manuellement. Ce choix structure une bonne partie de l'architecture (voir section 5).

---

## 2. Stack technique

| Couche | Techno |
|---|---|
| Environnement | Node.js 26 LTS (`.nvmrc`, `engines`, §7tertricies) |
| Framework | Next.js 16 (App Router) + TypeScript |
| UI | Tailwind CSS |
| Base de données | PostgreSQL (via Docker en local, Neon en production) |
| ORM | Prisma |
| Email transactionnel | Resend |
| Build tool | Turbopack |

Le projet est un **monolithe Next.js unique** : le site vitrine (marketing) et l'application (recherche de tuteur, inscription instructeur, admin) vivent dans le même projet, sous des routes différentes. Ce n'était pas le cas au départ — vitrine et app ont été fusionnées en cours de route pour éviter de maintenir deux déploiements séparés.

---

## 3. Structure du projet

```
src/
├── middleware.ts                       # Protège /bleSseD, /pedagogie, /administratif et leurs API (voir §7bis/§7decies) ; /mon-compte, /espace-instructeur et /anglais-technique/mon-abonnement (comptes utilisateurs, §7quindecies)
├── lib/
│   ├── prisma.ts                       # Client Prisma (singleton, adaptateur pg)
│   ├── bleSseD-auth.ts                 # Création/vérification du token de session (payload {sub, username, role, exp}, voir §7bis)
│   ├── admin-permissions.ts            # getRoleFromHeaders() / requireRole() — contrôle d'accès par rôle (voir §7decies)
│   ├── password.ts                     # hashPassword/verifyPassword (scrypt, format salt:hash) — partagé par tous les comptes admin
│   ├── rate-limit.ts                   # rateLimit() / startAttempt() : limites par IP (formulaires, inscriptions, envois de fichiers, connexions) — §7sedecies
│   ├── contact.ts                      # Coordonnées publiques (email, téléphones, fiche vCard) — §7septdecies
│   ├── site.ts                         # siteOrigin() : adresse officielle du site pour les liens envoyés par email — §7sedecies
│   ├── library.ts                      # Bibliothèque : slugs, code de référence, forme publique d'une ressource, normalisation des liens
│   ├── library-server.ts               # Bibliothèque : recherche d'une ressource par slug ou id (serveur uniquement)
│   ├── r2.ts                           # Client S3/R2 + helpers upload/delete/get (voir §7ter), clés des corrigés (bucket privé), pending/ des inscriptions, uploadedFileError()
│   ├── user-auth.ts / user-session.ts  # Comptes utilisateurs : cookie de session, compte connecté, jetons d'email (voir §7quindecies)
│   ├── user-emails.ts                  # Emails aux comptes (confirmation, mot de passe oublié, instructeur retenu, anglais technique)
│   ├── english-plans.ts                # Anglais technique : manuels, formules (durées, prix), moyens de paiement — importable côté client (§7novodecies)
│   ├── english.ts                      # Anglais technique, serveur : numéros de paiement, référence AT-XXXXXX, dates, lien de désinscription signé (§7novodecies)
│   ├── english-chapters.ts             # Anglais technique : liste des chapitres et règles de progression (70 %, critères de fin, verrous) — importable côté client (§7duovicies)
│   ├── english-progress.ts             # Anglais technique, serveur : enregistrement et lecture de la progression (§7duovicies)
│   └── market.ts / forum.ts            # Marché des instructeurs et forum : validation, règles d'accès
├── app/
│   ├── inscription/ , connexion/       # Création de compte (élève/parent/instructeur) et connexion — page.tsx + <Nom>Client.tsx
│   ├── reinitialiser-mot-de-passe/     # Nouveau mot de passe (lien reçu par email)
│   ├── mon-compte/                     # Tableau de bord du compte (raccourcis, profil, mot de passe) — privé
│   ├── espace-instructeur/             # Marché des annonces, instructeurs approuvés — privé
│   ├── forum/ , forum/[id]/            # Forum (Questions, Salle des profs) et page d'un sujet
│   ├── bibliotheque/corriges/          # Étagère des corrigés, réservée aux comptes
│   ├── anglais-technique/              # Manuels d'anglais technique : présentation, chapitres, application mobile (liste d'attente) et formules pro (§7octodecies, §7novodecies, §7unvicies)
│   │   ├── inscription/                # Inscription à la version pro (manuel, formule, études, compte) — §7novodecies
│   │   ├── mon-abonnement/             # Statut, paiement Mobile Money, renouvellement, nouveautés — privé
│   │   └── nouveautes/                 # Désinscription des emails « nouveautés » (lien signé)
│   ├── layout.tsx                      # Layout racine : métadonnées globales (Open Graph, Twitter Card, favicon, vérification Bing/Google — voir §7novies)
│   ├── page.tsx                        # Accueil : requêtes Prisma (instructeurs, chiffres), métadonnées, JSON-LD (EducationalOrganization) ; sections dans components/home/ (§7tervicies)
│   ├── sitemap.ts                      # Génère /sitemap.xml (routes publiques, voir §7novies)
│   ├── robots.ts                       # Génère /robots.txt (bloque /bleSseD, /pedagogie, /administratif, /api, /modifier-profil)
│   ├── trouver-un-tuteur/
│   │   ├── page.tsx                    # Composant serveur : métadonnées uniquement, affiche le client
│   │   └── TrouverUnTuteurClient.tsx   # Recherche + fiches instructeurs (composant client, logique inchangée)
│   ├── bibliotheque/                   # Bibliothèque v2 (voir §7quaterdecies)
│   │   ├── layout.tsx                  # Polices propres à la bibliothèque (Cormorant Garamond, IBM Plex Mono)
│   │   ├── page.tsx                    # Composant serveur : métadonnées
│   │   ├── BibliothequeClient.tsx      # Accueil en étagère (une étagère par matière/type/niveau, recherche, vue liste)
│   │   └── [key]/
│   │       ├── page.tsx                # Page serveur d'une ressource (slug), métadonnées SEO, redirection id → slug
│   │       └── ClasseurClient.tsx      # Classeur à onglets : fiche d'index, lecture en ligne, téléchargement
│   ├── register-instructor/
│   │   ├── page.tsx                    # Composant serveur : métadonnées
│   │   └── RegisterInstructorClient.tsx # Inscription instructeur (+ upload fichiers)
│   ├── suggestions/ , soutenir/        # Même découpage page.tsx (serveur) + <Nom>Client.tsx
│   ├── modifier-profil/[token]/page.tsx # Auto-édition du profil via lien secret (pas de métadonnées : page privée, exclue du sitemap/robots)
│   ├── bleSseD/                        # Panneau SUPER_ADMIN (accès complet, voir §7bis/§7decies)
│   │   ├── page.tsx                    # Panneau admin (thème sombre) : Instructeurs, Demandes, Suggestions, Liste d'attente, Bibliothèque, Comptes, Mon compte
│   │   └── login/page.tsx              # Connexion SUPER_ADMIN (identifiant + mot de passe), avec "Mot de passe oublié ?" (voir §7terdecies)
│   ├── pedagogie/
│   │   └── page.tsx                    # Panneau PEDAGOGIE : Instructeurs (lecture/statut, sans re-upload fichiers), Bibliothèque (complet), Contrats (voir §7undecies), Mon compte
│   ├── administratif/
│   │   └── page.tsx                    # Panneau ADMINISTRATIF : Demandes (complet), Instructeurs (lecture seule), Bibliothèque (complet, depuis octobre 2026), Marché, Anglais technique, Mon compte
│   └── dev_edco_si/san_other/
│       └── login/page.tsx              # Connexion partagée PEDAGOGIE / ADMINISTRATIF, redirige selon le rôle renvoyé (voir §7decies)
├── api/
│       ├── instructors/route.ts              # Liste publique des instructeurs (APPROVED), filtrable (matière/niveau/mode/ville/commune)
│       ├── anglais/progression/route.ts      # GET/POST : progression d'anglais technique du compte connecté (§7duovicies)
│       ├── mobile/progress/route.ts          # GET/POST : même progression, pour l'application Android (jeton Bearer, §7tricies)
│       ├── subjects/route.ts                 # Liste des matières
│       ├── contact/route.ts                  # Demande de mise en relation → admin
│       ├── contact-message/route.ts          # Formulaire de contact général → admin
│       ├── register-instructor/route.ts      # Inscription + upload photo/CNI/CV
│       ├── register-instructor/presign/route.ts # Présignature upload direct navigateur → R2
│       ├── instructors/edit/[token]/route.ts # GET/PATCH profil via jeton secret
│       ├── instructors/edit/[token]/files/route.ts # PATCH re-upload photo/CNI/CV (voir §7quater)
│       ├── waitlist/route.ts                 # POST : inscription liste d'attente (matière sans instructeur dispo)
│       ├── resources/route.ts                # Liste publique des ressources (filtres : subject, level, chapter, type, q)
│       ├── resources/[key]/route.ts          # Détail d'une ressource + documents de son classeur
│       ├── resources/[key]/view/route.ts     # POST — compte une consultation
│       ├── resources/[key]/download/route.ts # GET — téléchargement forcé (URL R2 signée) + compteur
│       ├── account/route.ts                  # PATCH — tout compte admin connecté change son propre identifiant/mot de passe (voir §7terdecies)
│       ├── dev_edco_si/san_other/login/route.ts # POST — vérifie identifiant/mot de passe pour PEDAGOGIE/ADMINISTRATIF, renvoie le rôle
│       └── bleSseD/
│           ├── login/route.ts                    # Vérifie identifiant/mot de passe SUPER_ADMIN, pose le cookie de session
│           ├── logout/route.ts                   # Supprime le cookie de session
│           ├── forgot-password/route.ts          # POST — réinitialise le mot de passe SUPER_ADMIN via ADMIN_RECOVERY_KEY (voir §7terdecies)
│           ├── admin-users/route.ts + [id]/       # CRUD des comptes admin, réservé SUPER_ADMIN (voir §7decies)
│           ├── instructors/route.ts              # Liste complète (modération) — accès filtré par rôle via requireRole()
│           ├── instructors/[id]/route.ts         # PATCH statut (APPROVED/SUSPENDED/PENDING)
│           ├── instructors/[id]/edit-link/route.ts # POST — nouveau lien /modifier-profil envoyé par email à l'instructeur (SUPER_ADMIN, §7sedecies)
│           ├── instructors/[id]/document/route.ts # Sert CNI/CV (protégé par le middleware), chaque ouverture journalisée (§7septvicies)
│           ├── document-access-logs/route.ts     # Journal des consultations CNI/CV, SUPER_ADMIN (§7septvicies)
│           ├── instructors/[id]/export/route.ts  # GET — génère et télécharge la fiche CSV d'un instructeur (infos + historique de contrats, voir §7duodecies)
│           ├── match-requests/route.ts + [id]/    # Gestion des demandes de mise en relation
│           ├── waitlist/route.ts                 # GET : liste d'attente (SUPER_ADMIN uniquement)
│           ├── resources/route.ts + [id]/         # CRUD bibliothèque (lecture pour les 3 rôles, écriture SUPER_ADMIN + PEDAGOGIE) ; PATCH chapitre/position/niveau
│           ├── chapters/route.ts + [id]/          # CRUD des chapitres (classeurs) de la bibliothèque
│           ├── subjects/[id]/route.ts             # PATCH — couleur d'une matière sur l'étagère
│           ├── resources/presign/route.ts         # Présignature upload document/exercice → R2
│           ├── feedback/route.ts + [id]/          # Suggestions (SUPER_ADMIN uniquement)
│           ├── contracts/route.ts + [id]/ + [id]/entries/ # CRUD contrats instructeur/matière/niveau + saisie mensuelle (voir §7undecies)
│           ├── corrections/ + presign/ + [id]/    # Corrigés : upload vers R2 privé, aperçu, retrait (voir §7quindecies)
│           ├── market-offers/ + [id]/ , market-interests/[id]/ # Marché : annonces et décisions sur les candidatures
│           ├── english-subscriptions/ + [id]/     # Anglais technique : liste, validation/refus des paiements, annulation (§7novodecies)
│           ├── english-announcements/route.ts     # Anglais technique : annonce « nouveau contenu » par email
│           ├── app-waitlist/ + [id]/              # Liste d'attente de l'application mobile : lecture, retrait d'un contact (§7unvicies)
│           ├── site-users/route.ts                # Comptes du site : liste, chiffres, export CSV (SUPER_ADMIN, §7vicies)
│           └── forum/route.ts                     # Modération : signalements, masquer/rétablir
│       ├── compte/**                         # Comptes utilisateurs : inscription, connexion, confirmation, mot de passe (voir §7quindecies)
│       ├── anglais/**                        # Anglais technique : inscription, abonnements, déclaration de paiement, préférences, désinscription (§7novodecies)
│       ├── cron/anglais-abonnements/route.ts # Tâche quotidienne Vercel (vercel.json) : expiration et rappel « fin dans 7 jours »
│       ├── corrections/ + [id]/              # Corrigés pour les comptes connectés (liste, URL signée)
│       ├── espace-instructeur/annonces/**    # Marché côté instructeur (annonces, candidature)
│       └── forum/**                          # Sujets, réponses, suppressions, signalements
├── components/
│   ├── SiteHeader.tsx      # Header partagé, thème clair/sombre selon la page
│   ├── ScrollReveal.tsx    # Fondu + glissement au chargement/scroll (IntersectionObserver)
│   ├── home/               # Sections de l'accueil (§7tervicies) : HomeHero, ServicesBento, TechEnglishSection (+ AudioSample),
│   │                       #   HowItWorks (+ StepsTimeline), AppSection, FinalCta, HomeFooter, icons.tsx (icônes SVG), types.ts
│   ├── MarketingStyles.tsx # Ancien système CSS custom (conservé, plus utilisé activement)
│   ├── FileDropzone.tsx   # Zone de glisser-déposer réutilisable (register-instructor, modifier-profil)
│   ├── admin/LibraryManager.tsx     # Onglet Bibliothèque commun aux 3 panneaux admin (canEdit), colonne Corrigé
│   ├── admin/MarketManager.tsx      # Onglet Marché (/bleSseD, /administratif)
│   ├── admin/EnglishSubscriptionsManager.tsx # Onglet Anglais technique (/bleSseD, /administratif) : paiements à vérifier, annonces
│   ├── admin/SiteUsersManager.tsx   # Onglet Utilisateurs du site (/bleSseD) : chiffres, liste, copie des emails, export CSV (§7vicies)
│   ├── admin/ForumModeration.tsx    # Onglet Forum (/bleSseD, /pedagogie)
│   ├── compte/ui.tsx                # Styles et composants des pages de comptes, hook useAccount()
│   ├── forum/shared.tsx             # Auteur + badge, dates relatives du forum
│   └── bibliotheque/
│       ├── shared.ts               # Types et utilitaires de l'étagère et du classeur (couleurs lisibles, vidéos intégrées…)
│       └── PdfReader.tsx           # Lecteur PDF page par page (PDF.js chargé depuis un CDN), plein écran

prisma/
└── schema.prisma           # Schéma de données (source de vérité)

create-admin-user.js         # Script local (non commité, voir §7decies) pour créer/mettre à jour un compte admin
scripts/backfill-resource-slugs.mjs  # Donne un slug aux ressources créées avant la bibliothèque v2 (lancé une fois, voir §7quaterdecies)
scripts/build-chapter-package.mjs   # Paquet (zip) d'un chapitre pour l'application mobile : fabrication, envoi sur R2, manifeste src/data/mobile-chapters.json (§7novovicies)
scripts/build-vocab.mjs             # vocab.json d'un chapitre, extrait des tableaux de vocabulaire de sa page (§7untricies) ; extraction dans scripts/lib/vocab.mjs
scripts/build-speaking.mjs          # speaking.json d'un chapitre, extrait de ses sections « Speaking practice » (§7duotricies) ; extraction dans scripts/lib/speaking.mjs, outils communs dans scripts/lib/html.mjs

public/
├── uploads/photos/          # Vide, plus utilisé (photos servies depuis R2 désormais, voir §7ter)
├── images/hero/             # Fonds d'écran des sections héro (accueil, trouver-un-tuteur, register-instructor)
├── images/comptes/          # Fonds photo (Unsplash) des pages de comptes, espace instructeur et forum (voir §7quindecies)
├── images/bibliotheque/     # fond-etagere.jpg (fond de l'étagère, photo Unsplash) ; hero.jpeg / pattern.jpeg (ancienne bibliothèque, inutilisés)
└── marketing/               # Assets de l'ancienne vitrine HTML/CSS (dont le logo, réutilisé comme favicon et image Open Graph)

private-uploads/
└── instructors/[id]/        # Vide, plus utilisé (CNI/CV servis depuis R2 désormais, voir §7ter)
```

---

## 4. Modèle de données (résumé)

- **`Instructor`** — profil, statut de modération (`PENDING` / `APPROVED` / `SUSPENDED`), `photoUrl` (URL publique complète R2, ex. `https://pub-xxxx.r2.dev/<id>.jpg`), `cniUrl`/`cvUrl` (noms de fichiers seulement, ex. `cni.pdf` — la clé R2 complète est reconstruite à la lecture, voir §7ter), `editToken` (UUID secret pour l'auto-édition). `type` inclut désormais `REPETITEUR_PROFESSIONNEL` (en plus de `ETUDIANT`/`PROF_COLLEGE`/`PROF_LYCEE`) pour les instructeurs qui enseignent comme activité professionnelle sans être étudiant ni professeur en établissement. `levels` inclut désormais `PRIMAIRE` (en plus de `COLLEGE`/`LYCEE`/`ALL`). `mode` (`TeachingMode` : `DOMICILE`/`EN_LIGNE`/`LES_DEUX`), `city` et `commune` (String, cette dernière limitée à une liste fixe côté formulaire : les 13 communes d'Abidjan + Bingerville/Anyama/Songon, plus "Autre") permettent le filtrage géographique sur `/trouver-un-tuteur`. Depuis le système multi-rôles (§7decies), un instructeur peut aussi être lié à un ou plusieurs `Contract`.
- **`Subject`** + **`InstructorSubject`** — relation many-to-many entre instructeurs et matières. `Subject` est aussi lié à `Contract` (une matière peut faire l'objet de plusieurs contrats, un par instructeur/niveau).
- **`ContactMessage`** — messages du formulaire de contact général du site.
- **`MatchRequest`** — une demande "je veux cet instructeur", avec un `status` (`NEW` / `CONTACTED` / `DONE`) que l'admin fait avancer manuellement.
- **`WaitlistEntry`** — inscription d'un parent à la liste d'attente quand aucun instructeur n'est disponible pour une matière donnée (`email` + `subjectId`).
- **`Resource`** — un contenu de la bibliothèque pédagogique : `type` (`DOCUMENT`/`VIDEO`/`EXERCICE`/`LIEN`), `subjectId`, `level` (`AcademicLevel`, défaut `ALL`), et soit `fileUrl` (DOCUMENT/EXERCICE, fichier hébergé sur R2 — bucket photos, préfixe `resources/`), soit `externalUrl` (VIDEO/LIEN, URL externe type YouTube/Vimeo — pas d'upload vidéo). Depuis la v2 (§7quaterdecies) : `slug` (URL publique `/bibliotheque/<slug>`, unique), `chapterId` (classeur, optionnel), `position` (ordre des onglets dans le classeur), `refNumber` (auto-incrémenté, sert au code de référence affiché, ex. `MATH-3E-07-C`), `viewCount` et `downloadCount`. Accessible à tous sans authentification ; seul son éventuel corrigé (`Correction`, §7quindecies) est réservé aux comptes connectés.
- **`Chapter`** — un chapitre de la bibliothèque, affiché comme un classeur : `subjectId`, `title`, `slug` (unique par matière), `level`, `classe` (texte libre, ex. « 3e », « Tle D »), `order`. Sa suppression détache ses ressources sans les supprimer.
- **`Subject.color`** — couleur (hex) des tranches de la matière sur l'étagère ; sans couleur choisie, une couleur est attribuée automatiquement.
- **`AdminUser`** — un compte du back-office (`username` unique, `passwordHash` scrypt, `role` : `AdminRole`, `sessionVersion`). Remplace l'ancien mot de passe admin unique partagé (voir §7decies). `sessionVersion` est incrémenté à chaque changement de mot de passe ou de rôle pour invalider les sessions ouvertes (§7sedecies).
- **`AdminRole`** *(enum)* — `SUPER_ADMIN` / `PEDAGOGIE` / `ADMINISTRATIF`.
- **`Contract`** — un engagement instructeur/matière/niveau (`instructorId`, `subjectId`, `level`), créé et suivi depuis le panneau Pédagogie. Porte plusieurs `ContractEntry` (un par mois suivi).
- **`ContractEntry`** — une entrée mensuelle d'un contrat : `month` (date, premier du mois), `studentCount`, `sessionCount`, `amountReceived`. Unique par `(contractId, month)` — une seule entrée par mois et par contrat, modifiable (upsert) plutôt que dupliquée.
- **`User`** + **`UserRole`** *(enum `ELEVE`/`PARENT`/`INSTRUCTEUR`/`APPRENANT`)* — compte du site (distinct d'`AdminUser`) : email unique en minuscules, `passwordHash`, prénom/nom, `classe` (élève), `emailVerifiedAt` (connexion impossible avant confirmation), `instructorId` (unique : compte instructeur ↔ fiche `Instructor`, supprimé avec la fiche), `sessionVersion` (incrémenté au changement de mot de passe, §7sedecies). Voir §7quindecies. Pour l'anglais technique (§7novodecies) : `studyField` (études ou métier, texte libre) et `englishNewsOptIn` (emails « nouveautés »).
- **`EnglishSubscription`** + **`EnglishManual`** *(`A`/`B`)*, **`EnglishPlan`** *(`AUTONOME`/`GUIDE`/`SPRINT`/`COACHE`)*, **`EnglishSubscriptionStatus`** *(`PENDING_PAYMENT`/`PAYMENT_DECLARED`/`ACTIVE`/`EXPIRED`/`CANCELLED`)* — abonnement d'un compte à un manuel d'anglais technique : prix figé à l'inscription (`priceFcfa`), `reference` unique à mettre dans le motif du paiement, moyen et identifiant de transaction déclarés par l'apprenant, `adminNote` (motif de refus), `validatedBy`, `startsAt`/`endsAt`, `reminderSentAt`. §7novodecies.
- **`EnglishAnnouncement`** — annonce « nouveau contenu » envoyée par l'équipe (titre, message, lien, nombre d'emails acceptés, auteur).
- **`AppWaitlistEntry`** — contact laissé pour être prévenu de la sortie de l'application mobile : `email` ou `whatsapp` (uniques, format international +225…), `notifiedAt`. §7unvicies.
- **`EnglishLessonProgress`** — progression d'un compte dans une leçon d'anglais technique : `chapter`, `lesson`, `bestScore` (meilleur score), `maxScore`, `completedAt` (date où la leçon a atteint 70 %). Unique par `(userId, chapter, lesson)`. §7duovicies.
- **`EnglishChapterProgress`** — critères d'un chapitre qui ne dépendent pas d'une leçon (`selfCheckDone`, `messageWords`, `challengeDone`) et `completedAt` (chapitre terminé, débloque le suivant). Unique par `(userId, chapter)`. §7duovicies.
- **`UserToken`** + **`UserTokenType`** *(`VERIFY_EMAIL`/`RESET_PASSWORD`)* — jeton à usage unique envoyé par email ; seule l'empreinte SHA-256 (`tokenHash`) est stockée, avec `expiresAt`/`usedAt`.
- **`Correction`** — corrigé d'une `Resource` (un seul par ressource, `resourceId` unique) : `fileExt`, compteurs vues/téléchargements. Fichier dans le bucket R2 privé, `corrections/<id>.<ext>`.
- **`MarketOffer`** + **`MarketOfferStatus`** *(`OPEN`/`FILLED`/`CLOSED`)* — annonce du marché des instructeurs, publiée par l'équipe (matière, niveau, classe, mode, lieu, rythme, rémunération, description — jamais les coordonnées de la famille).
- **`MarketInterest`** + **`MarketInterestStatus`** *(`PENDING`/`SELECTED`/`DECLINED`)* — un instructeur positionné sur une annonce (unique par annonce et instructeur), avec un message optionnel.
- **`DocumentAccessLog`** — une ligne par ouverture d'une CNI ou d'un CV d'instructeur : compte admin (`adminId`, `adminUsername` et `adminRole` recopiés), `instructorId`, `documentType` (`cni`/`cv`), `ip`, date. Sans relation, pour survivre à la suppression du compte ou de l'instructeur. §7septvicies.
- **`ForumThread`** + **`ForumSpace`** *(`QUESTIONS`/`SALLE_DES_PROFS`)*, **`ForumPost`**, **`ForumReport`** — sujets, réponses et signalements du forum ; `hidden` pour la modération, `replyCount` et `lastActivityAt` tenus à jour pour la liste.

Voir `prisma/schema.prisma` pour le détail exact des champs et enums.

---

## 5. Flux principaux

### Un parent trouve un tuteur
1. `/trouver-un-tuteur` — liste filtrable par matière, données réelles via `/api/instructors`.
2. Le parent clique "Choisir cet instructeur" → modal → `POST /api/contact`.
3. Ça crée un `MatchRequest` en base **et** envoie un email à l'admin (jamais à l'instructeur).
4. L'équipe (SUPER_ADMIN ou ADMINISTRATIF) traite la demande dans son panneau, onglet "Demandes".

### Un instructeur s'inscrit
1. `/register-instructor` — formulaire avec upload obligatoire de 3 fichiers : photo (min. 800×800px, vérifié côté serveur sans dépendance externe), CNI, CV.
2. `POST /api/register-instructor` (multipart) valide, stocke les fichiers, crée l'`Instructor` en statut `PENDING`.
3. Email de notification à l'admin + (tentative de) confirmation à l'instructeur avec son `editLink`.
4. L'équipe (SUPER_ADMIN ou PEDAGOGIE) approuve/suspend depuis son panneau.
5. L'instructeur peut revenir modifier ses infos via son lien secret (`/modifier-profil/[token]`) — toute modification (texte ou fichiers) repasse le profil en `PENDING`.

### La pédagogie suit un engagement instructeur
1. Depuis `/pedagogie`, onglet "Contrats", création d'un `Contract` (instructeur + matière + niveau).
2. Chaque mois, saisie d'une `ContractEntry` (nombre d'élèves, nombre de séances, montant reçu) — la saisie remplace celle du mois si elle existe déjà (pas de doublon).
3. L'historique complet est consultable par contrat, et exportable par instructeur (voir §7duodecies).

---

## 6. Lancer le projet en local

```bash
nvm use                          # Node 26, lu dans .nvmrc (§7tertricies)
npm install
docker start tutoring_postgres   # ou docker compose up -d si le conteneur n'existe pas encore
npx prisma generate
npm run dev
```

Variables d'environnement nécessaires (`.env`, jamais commité) :
```
DATABASE_URL=
RESEND_API_KEY=
ADMIN_NOTIFICATION_EMAIL=
ADMIN_SESSION_SECRET=       # voir §7bis
USER_SESSION_SECRET=        # optionnel, voir §7quindecies (à défaut, ADMIN_SESSION_SECRET est utilisé)
ADMIN_RECOVERY_KEY=         # voir §7terdecies et §7quatervicies — 32 caractères minimum, jamais partagé en clair, y compris ici
R2_ACCOUNT_ID=              # voir §7ter
R2_ACCESS_KEY_ID=           # voir §7ter
R2_SECRET_ACCESS_KEY=       # voir §7ter
R2_BUCKET_PHOTOS=           # voir §7ter
R2_BUCKET_PRIVATE=          # voir §7ter
R2_PUBLIC_URL_PHOTOS=       # voir §7ter
ENGLISH_PAYMENT_NUMBERS=    # anglais technique, §7novodecies : "WAVE=+225 …;ORANGE_MONEY=+225 …" (vide = inscriptions fermées)
CRON_SECRET=                # tâche quotidienne Vercel, §7novodecies (chaîne aléatoire, ex. openssl rand -base64 32)
```

**Créer un compte admin en local** (script non commité, voir §7decies) :
```bash
node --env-file=.env create-admin-user.js <identifiant> <mot_de_passe> <SUPER_ADMIN|PEDAGOGIE|ADMINISTRATIF>
```

**Travailler avec Claude Code** (novembre 2026, sur le PC Ubuntu de Michaël) : lancer `claude` à la racine
du dépôt. Claude Code lit automatiquement `CLAUDE.md` (consignes) et `.claude/settings.json`
(autorisations communes, commitées) :
- autorisées sans demander : `npx tsc --noEmit`, `npx prisma generate`, `npm run build` ;
- toujours soumises à accord : `prisma db push`, `git commit`, `git merge`, `git rebase`, `git reset`, `git am` ;
- refusées : `git push`, `prisma migrate`, `db push --force-reset` / `--accept-data-loss`, la CLI `vercel`,
  la lecture de `.env` et de `create-admin-user.js`.

Ces règles sont un garde-fou, pas un coffre-fort : elles bloquent la forme habituelle de la commande, pas
toutes ses variantes. Les autorisations accordées pendant une session (« Yes, and don't ask again ») vont
dans `.claude/settings.local.json`, personnel et ignoré par git. Le plan de l'anglais technique vit dans
le skill personnel `technical-english-manuals` (`~/.claude/skills/`), pas dans le dépôt public.

**Travail à deux** (décembre 2026) : un collaborateur, sous Windows 11 avec VS Code, peut modifier tout le
code. Guide d'installation et de travail : [`CONTRIBUTING.md`](../CONTRIBUTING.md). Règles :
- **`main` protégée** par un ruleset GitHub (Settings → Rulesets) : Pull request obligatoire avec
  1 approbation, suppression et force push interdits ; seul *Repository admin* (Michaël) est exempté, en
  mode *Always*, ce qui garde son `git merge --ff-only` + `git push`. Michaël seul relit, fusionne (donc
  met en ligne) et pousse le schéma sur Neon.
- **Chacun son `.env`** à partir de `.env.example` (aucune vraie valeur) ; les secrets de production ne
  se partagent pas. Le mot de passe de la base Docker locale vient de `POSTGRES_PASSWORD` dans `.env`
  (il était écrit en clair dans `docker-compose.yml`, public) et le port n'écoute plus que sur
  `127.0.0.1`. Un conteneur déjà créé garde son mot de passe : rien à changer pour `docker start`.
- **CI sans secret réel** : sur un dépôt où d'autres peuvent pousser, quiconque pousse une branche peut
  modifier le workflow et lire les secrets qu'il reçoit. La CI utilise donc une base PostgreSQL jetable
  (service Docker de GitHub Actions) et des valeurs factices, et la version de Node de `.nvmrc`.
- **Fins de ligne** : `.gitattributes` impose LF partout, pour éviter des différences fantômes entre
  Ubuntu et Windows.

---

## 7. Limitations connues / à traiter avant mise en production

- ~~`/admin` n'a aucune authentification.~~ **Réglé.** `/bleSseD/**`, `/pedagogie/**`, `/administratif/**` et leurs API sont protégés par une session admin (cookie signé), avec un contrôle d'accès par rôle. Voir sections 7bis et 7decies.
- ~~Fichiers uploadés stockés sur disque local.~~ **Réglé.** Photos, CNI et CV sont désormais stockés sur Cloudflare R2. Voir section 7ter.
- ~~Resend est en mode sandbox.~~ **Réglé.** Domaine `educonnect-ci.org` vérifié, emails envoyés depuis `notifications@educonnect-ci.org`. Voir section 7quinquies.
- ~~`/modifier-profil/[token]` ne permet de modifier que les champs texte.~~ **Réglé.** Photo/CNI/CV peuvent désormais être remplacés depuis ce même formulaire. Voir section 7quater.
- ~~Un seul compte admin, pas de gestion multi-utilisateurs.~~ **Réglé.** Système multi-comptes à trois rôles (SUPER_ADMIN/PEDAGOGIE/ADMINISTRATIF), gestion des comptes et récupération de mot de passe. Voir sections 7decies et 7terdecies.

---

## 7bis. Authentification admin (mécanisme de session)

Cette section décrit le mécanisme de session commun aux trois panneaux ; la gestion des comptes et des rôles est détaillée en §7decies.

**Principe** : un cookie de session (`admin_session`, httpOnly) signé en HMAC-SHA256, dont le payload contient `{ sub, username, role, exp }` (identifiant du compte, nom d'utilisateur, rôle, expiration). Un middleware unique vérifie ce cookie sur toutes les routes protégées, détermine si l'accès est autorisé selon le rôle, et transmet le rôle résolu aux routes API via l'en-tête interne `x-admin-role` (voir §7decies).

```
src/
├── middleware.ts (ou proxy.ts en Next.js 16, voir note)  # Vérifie le cookie, applique les règles d'accès par rôle, forwarde x-admin-role
├── lib/
│   ├── bleSseD-auth.ts                  # Création/vérification du token de session (HMAC, compatible Edge)
│   └── admin-permissions.ts             # getRoleFromHeaders() / requireRole() — voir §7decies
└── app/
    ├── bleSseD/login/page.tsx           # Connexion SUPER_ADMIN (identifiant + mot de passe, + "mot de passe oublié")
    ├── dev_edco_si/san_other/login/page.tsx # Connexion partagée PEDAGOGIE / ADMINISTRATIF
    └── api/
        ├── bleSseD/login/route.ts                # Vérifie identifiant + mot de passe SUPER_ADMIN → pose le cookie
        ├── bleSseD/logout/route.ts               # Supprime le cookie
        └── dev_edco_si/san_other/login/route.ts  # Vérifie identifiant + mot de passe PEDAGOGIE/ADMINISTRATIF → pose le cookie, renvoie le rôle
```

**Détails techniques** :
- Le hachage du mot de passe (scrypt, coûteux, résistant au brute-force) est centralisé dans `lib/password.ts` (`hashPassword`/`verifyPassword`, format `salt:hash`), utilisé par toutes les routes de connexion et de gestion de comptes.
- La signature/vérification du cookie utilise Web Crypto (HMAC), compatible à la fois Edge et Node — nécessaire car le middleware Next.js tourne par défaut sur le runtime Edge, qui n'a pas accès à `crypto.scrypt`.
- Aucune dépendance npm supplémentaire.
- Session valable 7 jours.

**Note (Next.js 16)** : la convention `middleware.ts` est dépréciée au profit de `proxy.ts` (même fonctionnement, juste un renommage). Le fichier vit actuellement en `src/middleware.ts` — Next.js affiche déjà "proxy.ts" dans les logs de compilation (nom interne de l'étape), mais le fichier physique n'a pas encore été renommé. À faire quand on voudra suivre la nouvelle convention : `mv src/middleware.ts src/proxy.ts`.

**Protection anti-bruteforce** : les routes de connexion (`/api/bleSseD/login`, `/api/dev_edco_si/san_other/login`) et de récupération (`/api/bleSseD/forgot-password`) limitent à 5 tentatives échouées par IP sur une fenêtre de 15 minutes (modèle `LoginAttempt` en base, comptage par IP via l'en-tête `x-forwarded-for`). Au-delà, la route renvoie `429` sans même vérifier les identifiants fournis.

---

## 7ter. Stockage de fichiers (Cloudflare R2)

**Fournisseur** : Cloudflare R2, choisi pour l'absence de frais de sortie (egress) et un palier gratuit généreux (10 Go / 10M lectures mensuelles). API compatible S3 (`@aws-sdk/client-s3`).

**Deux buckets** :
- `educonnect-photos` — public (accès direct via sous-domaine `r2.dev` ou domaine personnalisé)
- `educonnect-private` — privé, jamais exposé directement (CNI, CV)

**Variables d'environnement** (`.env`, jamais commité) :
```
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_PHOTOS=educonnect-photos
R2_BUCKET_PRIVATE=educonnect-private
R2_PUBLIC_URL_PHOTOS=   # ex. https://pub-xxxx.r2.dev
```

**Fichiers concernés** :
```
src/
├── lib/
│   └── r2.ts                                     # Client S3/R2 + helpers (upload, delete, get, construction des clés)
└── app/api/
    ├── register-instructor/route.ts               # Upload initial (inscription) → écrit sur R2
    └── bleSseD/instructors/[id]/
        ├── files/route.ts                          # Remplacement de fichiers par l'admin → écrit sur R2
        └── document/route.ts                       # Sert CNI/CV à l'admin → lit depuis R2 (protégé par le middleware, voir §7bis)
```

**Convention de nommage des clés** :
- Photo publique : `<instructorId>.<ext>` à la racine du bucket `educonnect-photos`
- Documents privés : `instructors/<instructorId>/cni.<ext>` et `instructors/<instructorId>/cv.<ext>` dans `educonnect-private`

**Nettoyage effectué lors de la migration** : les instructeurs créés avant cette migration (fichiers en local uniquement, jamais poussés sur R2) ont été supprimés de la base ainsi que leurs fichiers locaux — pas de script de migration rétroactive vers R2, la base a été repartie propre. Le dossier `public/uploads/photos/` et `private-uploads/` ne sont plus utilisés par le code actif mais restent présents sur le disque (vides), pas encore supprimés du dépôt.

**Limitation connue** : le SDK AWS v3 affiche un avertissement de dépréciation pour Node < 22 à partir de janvier 2027 — réglé par le passage à Node 26 (§7tertricies).

---

## 7quater. Re-upload de fichiers dans `/modifier-profil/[token]`

L'instructeur peut désormais remplacer sa photo, sa CNI et/ou son CV depuis son lien d'auto-édition, sans repasser par une nouvelle inscription.

**Principe** : trois champs fichiers optionnels dans le formulaire — laisser un champ vide conserve le fichier existant. À la soumission, les champs texte sont d'abord enregistrés (comme avant), puis les fichiers (si fournis) sont envoyés séparément via une route dédiée. Comme pour l'édition texte, tout remplacement de fichier repasse le profil en `PENDING`.

**Fichier ajouté** :
```
src/app/api/instructors/edit/[token]/
└── files/route.ts   # PATCH — accepte photo/cni/cv en multipart, upload vers R2 (voir §7ter),
                      # supprime l'ancien fichier si son extension change, repasse le statut en PENDING
```

Cette route réutilise la même logique de validation et d'upload R2 que `bleSseD/instructors/[id]/files/route.ts` (dimensions minimales de la photo, types MIME autorisés, tailles max), mais résout l'instructeur via son `editToken` plutôt qu'un `id`, puisque l'instructeur n'est jamais authentifié — le lien secret fait office d'unique protection.

---

## 7quinquies. Domaine et emails transactionnels (Resend)

**Domaine** : `educonnect-ci.org`, acheté et géré via Cloudflare Registrar (zone DNS déjà dans le même compte que R2). L'extension `.org` a été choisie pour rester sur un seul registraire simple à opérer, plutôt que `.ci` qui exige un registraire accrédité ARTCI/NIC.CI séparé.

**Vérification Resend** : domaine ajouté sur resend.com/domains puis vérifié quasi instantanément — Resend dispose d'une intégration native avec Cloudflare qui pose automatiquement les enregistrements DNS nécessaires (TXT, CNAME/DKIM), sans copier-coller manuel.

**Adresse d'expédition** : les emails partent désormais de `notifications@educonnect-ci.org` (auparavant `onboarding@resend.dev`, propre au mode sandbox). Concerne les deux emails envoyés dans `register-instructor/route.ts` : la notification admin et la confirmation à l'instructeur avec son lien d'édition — cette dernière ne fonctionnait pas du tout avant (silencieusement bloquée par le sandbox).

**Limitation levée** : les emails peuvent désormais être envoyés vers n'importe quelle adresse, plus seulement celle du compte Resend.

---

## 7sexies. Déploiement (Vercel + Neon)

**Hébergement** : Vercel, déployé automatiquement depuis la branche `main` du dépôt GitHub à chaque push.

**Base de données de production** : Neon (PostgreSQL managé). Deux chaînes de connexion distinctes :
- **Poolée** (avec `-pooler` dans l'hôte) — utilisée par `DATABASE_URL` en production, nécessaire car les fonctions serverless ouvrent de nombreuses connexions courtes.
- **Directe** (sans `-pooler`) — utilisée ponctuellement pour `npx prisma db push` lors des évolutions de schéma. **Le schéma doit être poussé manuellement sur Neon après chaque migration locale** (pas d'automatisation de ce côté pour l'instant).

**Build Vercel** : le script `build` a été modifié en `prisma generate && next build` — Prisma 7 requiert cette génération explicite car une politique de sécurité npm sur Vercel bloque l'exécution automatique du `postinstall` de Prisma.

**Mode maintenance** : contrôlé par la variable d'environnement `MAINTENANCE_MODE` (`true`/`false`), lue dans `src/middleware.ts`. Quand actif, tout le site public est remplacé par `/maintenance`, **sauf** `/bleSseD/**` (accès équipe toujours possible) et `/suggestions`, `/soutenir`, `/api/feedback` (exemptés explicitement pour rester joignables même avant l'ouverture officielle), ainsi que les tâches planifiées `/api/cron/**` (§7novodecies). Changer la variable sur Vercel puis redéployer (`vercel --prod` ou "Redeploy" dans le tableau de bord) suffit à basculer, sans toucher au code.

**Incident notable (variables d'environnement)** : `DATABASE_URL` s'est retrouvée vide sur Vercel après une manipulation des variables d'environnement via la CLI, provoquant une erreur 500 générale (Prisma retombant sur `localhost:5432` par défaut). Point de vigilance pour la suite : vérifier l'ensemble des variables d'environnement après toute manipulation CLI (`vercel env rm`/`add`), pas seulement celle qu'on modifie intentionnellement.

**Incident du 29/12/2026 (`DATABASE_URL`, deuxième fois)** : après le déploiement du commit `cc32aa7` (vers 16 h 01 UTC), l'accueil et toutes les routes publiques qui lisent la base (`/api/subjects`, `/api/instructors`, `/api/resources`) répondaient 500, alors que `/connexion`, `/bibliotheque` ou `/forum` s'affichaient. Le commit n'y était pour rien (documentation, CI et Docker seulement) : le problème venait de la variable `DATABASE_URL` sur Vercel, corrigée par Michaël. À retenir :

- **Une variable modifiée sur Vercel ne prend effet qu'au déploiement suivant** : une erreur peut donc rester invisible, puis apparaître lors d'un déploiement sans rapport. Après toute modification, redéployer et vérifier tout de suite.
- **Reconnaître la panne** : `https://educonnect-ci.org/api/subjects` répond 500 au lieu de la liste des matières, et `/sitemap.xml` (généré pendant le build) ne contient plus que les pages fixes (14 au lieu de 237 ce jour-là). Un build réussi ne prouve pas que la base est joignable : le sitemap ignore volontairement cette erreur.
- **Trouver la cause** : Vercel → projet qui porte le domaine → *Logs*. `ECONNREFUSED` sur localhost = variable vide ; `password authentication failed` = mauvais mot de passe ; `quota` ou `endpoint is disabled` = problème côté Neon.
- **Corriger** : remettre l'URL Neon **avec `-pooler`** (environnement Production), puis **Redeploy**.

**Incident notable (mauvais déploiement en production)** : après un push contenant le système multi-rôles (commit `48d024f`), un ancien déploiement ("Redeploy of ...", rebuild d'un commit antérieur) est resté marqué comme déploiement de Production sur Vercel, alors que le nouveau build apparaissait pourtant comme "Ready" — résultat : le site en ligne montrait encore l'ancienne interface admin et l'ancien lien WhatsApp malgré le push. Diagnostiqué en comparant les horodatages/hash de commit dans la liste des déploiements Vercel ; corrigé en promouvant manuellement le bon déploiement via son menu "…" → "Promote to Production". Point de vigilance : après un push important, vérifier que le déploiement marqué "Production" correspond bien au dernier commit, pas seulement que le build a réussi.

---

## 7septies. Upload direct navigateur → R2 (contournement de la limite Vercel)

**Problème résolu** : les fonctions serverless Vercel refusent toute requête dépassant **4,5 Mo**, une limite non contournable. Les inscriptions depuis smartphone (photo + CNI + CV en une seule requête multipart) dépassaient régulièrement ce seuil, provoquant des échecs silencieux ("le serveur ne répond pas").

**Solution** : les fichiers ne transitent plus par l'API. Le navigateur uploade directement vers R2 via une URL présignée (signée temporairement, valable 5 minutes), et l'API ne reçoit que des métadonnées légères (type MIME, identifiants).

**Flux en trois temps**, appliqué aux trois formulaires concernés (`register-instructor`, admin, `modifier-profil`) :
1. **Présignature** — le navigateur demande une URL d'upload à une route `.../presign` (une par formulaire), qui calcule la clé R2 et signe l'URL via `getPresignedUploadUrl()` (`lib/r2.ts`).
2. **Upload direct** — le navigateur fait un `PUT` directement vers cette URL R2, sans jamais passer par le serveur Next.js.
3. **Finalisation** — le navigateur informe l'API (juste le type MIME, pas le fichier) que l'upload est terminé ; le serveur vérifie que l'objet existe bien sur R2 (`objectExists()`, via `HeadObjectCommand`) avant d'écrire en base — évite de créer des fiches avec des fichiers manquants si l'upload a été interrompu.

**Prérequis Cloudflare** : politique CORS sur les deux buckets (`educonnect-photos`, `educonnect-private`), autorisant `PUT`/`GET`/`HEAD` depuis `educonnect-ci.org` (et `localhost:3000` pour le développement) — sans ça, le navigateur bloque les requêtes vers R2 par sécurité.

Conséquence : les envois de fichiers (bibliothèque, corrigés, photos/CNI/CV) ne fonctionnent que depuis `https://educonnect-ci.org` (ou `localhost:3000`). Depuis l'adresse technique d'un déploiement Vercel (`…vercel.app`), ou depuis l'adresse réseau du PC en développement (`192.168.x.x:3000`), R2 refuse la requête préalable (403) et le formulaire affiche « NetworkError when attempting to fetch resource. » (incident du 02/10/2026, ajout d'un document depuis l'adresse Vercel). Ces adresses ne sont pas ajoutées à la règle CORS : celle d'un déploiement Vercel change à chaque fois.

**Conséquence sur la validation** : le serveur ne voit plus jamais les octets bruts d'une photo, donc la vérification des dimensions minimales (800×800px), auparavant faite en lisant les en-têtes binaires côté serveur, est désormais faite **côté navigateur** (`src/lib/image-utils.ts`, via un élément `<img>` et `naturalWidth`/`naturalHeight`).

---

## 7octies. Confidentialité et notification d'approbation

**Page `/confidentialite`** : explique aux instructeurs pourquoi la CNI/CV sont demandées, comment elles sont stockées (bucket R2 privé, jamais public), qui y a accès (équipe EduConnect uniquement), et comment demander une suppression de données. Liée depuis le footer de la vitrine et depuis le formulaire d'inscription instructeur (à côté de l'explication sur les documents).

**Email d'approbation** : le PATCH de statut d'un instructeur envoie désormais un email à l'instructeur (`notifications@educonnect-ci.org`) uniquement lors de la **transition** vers `APPROVED` (comparaison avec le statut précédent avant mise à jour) — pas à chaque action admin si le profil est déjà approuvé, pour éviter le spam.

**Point de vigilance connu** : les emails partent bien mais atterrissent parfois en spam côté destinataire — comportement attendu pour un domaine d'envoi récent (`educonnect-ci.org`), la réputation du domaine s'améliore avec le volume d'envois légitimes dans le temps. Une vérification DMARC plus poussée a été identifiée comme piste d'amélioration mais reportée (non urgent).

---

## 7novies. Référencement (SEO)

**Métadonnées globales** (`src/app/layout.tsx`) : `metadataBase`, modèle de titre (`%s | EduConnect CI`), mots-clés, Open Graph et Twitter Card (image : logo, `public/marketing/images/logo-light.png`). Chaque page publique définit ensuite son propre titre/description qui vient compléter (pas remplacer) ces valeurs par défaut.

**Contrainte technique** : les pages publiques interactives (`trouver-un-tuteur`, `bibliotheque`, `register-instructor`, `suggestions`, `soutenir`) sont des composants client (`'use client'`), qui ne peuvent pas exporter `metadata` en Next.js. Chacune a donc été scindée en deux fichiers : `page.tsx` (composant serveur, exporte uniquement les métadonnées et affiche le composant client) et `<Nom>Client.tsx` (toute la logique existante, inchangée). `/modifier-profil/[token]` (page privée à jeton) n'a volontairement pas reçu ce traitement — elle est exclue du sitemap et bloquée dans `robots.txt`.

**`sitemap.ts` / `robots.ts`** : conventions de fichiers Next.js générant respectivement `/sitemap.xml` (liste les pages publiques) et `/robots.txt` (autorise `/`, bloque `/bleSseD`, `/pedagogie`, `/administratif`, `/api`, `/modifier-profil`).

**Données structurées** : un bloc JSON-LD `EducationalOrganization` a été ajouté sur l'accueil (`src/app/page.tsx`), pour aider Google à reconnaître EduConnect comme une entité/marque.

**Favicon** : la solution finale a été de régénérer directement le fichier `src/app/favicon.ico` à partir du vrai logo (via Python/Pillow, plusieurs tailles embarquées : 16/32/48/64px). Les tentatives précédentes (convention de fichier `src/app/icon.png`, puis déclaration manuelle `metadata.icons` avec un paramètre `?v=2`/`?v=3`) n'avaient pas suffi : le fichier `favicon.ico` par défaut de Next.js/Vercel restait présent et était servi préférentiellement par certains navigateurs indépendamment de la métadonnée. Après remplacement du fichier lui-même et suppression de `icon.png`, le vrai logo s'affiche correctement dans le navigateur.

**Vérification Bing Webmaster Tools et Google Search Console** : les deux ont été vérifiées via balise meta (`msvalidate.01` pour Bing, ajoutée dans `metadata.other` du layout ; méthode équivalente pour Google), et le sitemap soumis aux deux avec succès. Point de vigilance rencontré sur Bing : la propriété avait d'abord été enregistrée avec l'URL du sitemap comme "site" (`.../sitemap.xml`) au lieu du domaine racine, ce qui faisait échouer la soumission (`Feed url is not part of the site`) — corrigé en supprimant et recréant la propriété avec la bonne URL racine.

**Distinction importante à garder en tête** : ce travail améliore le référencement (apparaître dans les résultats de recherche) mais ne garantit pas l'apparition dans les *suggestions* de la barre de recherche (auto-complétion), qui dépend uniquement du volume réel de recherches des utilisateurs au fil du temps — aucun levier technique direct.

---

## 7decies. Système admin multi-rôles

**Problème résolu** : un seul mot de passe admin partagé (voir §7bis) ne permettait ni de savoir qui avait fait quoi, ni de limiter l'accès de certaines personnes de l'équipe à certaines fonctions seulement (par exemple, la personne en charge des demandes de mise en relation n'a pas besoin de pouvoir modifier les fichiers CNI/CV des instructeurs).

**Trois rôles** (`AdminRole`) :

| Rôle | Panneau | Accès |
|---|---|---|
| `SUPER_ADMIN` | `/bleSseD` | Accès complet : Instructeurs (y compris re-upload de fichiers), Demandes, Suggestions, Liste d'attente, Bibliothèque, Contrats, Comptes (gestion de tous les comptes admin) |
| `PEDAGOGIE` | `/pedagogie` | Instructeurs (liste, changement de statut, liens CNI/CV — **sans** re-upload de fichiers), Bibliothèque (complet), Contrats (création + saisie mensuelle) |
| `ADMINISTRATIF` | `/administratif` | Demandes (complet), Instructeurs (lecture seule), Bibliothèque (complet depuis octobre 2026 : documents, chapitres, corrigés, couleurs) |

Les onglets Suggestions et Liste d'attente restent réservés au `SUPER_ADMIN` (accessibles uniquement depuis `/bleSseD`). Chaque panneau dispose aussi d'un onglet "Mon compte" (voir §7terdecies).

**Connexion** :
- `SUPER_ADMIN` se connecte sur `/bleSseD/login` (identifiant + mot de passe), avec un lien "Mot de passe oublié ?" (voir §7terdecies).
- `PEDAGOGIE` et `ADMINISTRATIF` partagent une page de connexion commune, volontairement peu découvrable : `/dev_edco_si/san_other/login`. Après vérification, la redirection se fait vers `/administratif` ou `/pedagogie` selon le rôle renvoyé par l'API.

**Contrôle d'accès** : le middleware (§7bis) reconnaît trois familles de chemins protégés (`/bleSseD` + `/api/bleSseD`, `/pedagogie`, `/administratif`), vérifie que le rôle du cookie de session est autorisé pour le chemin demandé, puis transmet ce rôle aux routes API via l'en-tête interne `x-admin-role`. Comme la majorité des routes `/api/bleSseD/**` sont partagées entre les trois panneaux (pour éviter de dupliquer la logique métier), c'est un helper commun qui applique la règle fine par route :

```ts
// src/lib/admin-permissions.ts
getRoleFromHeaders(request)                    // lit x-admin-role
requireRole(request, ['SUPER_ADMIN', 'PEDAGOGIE'])  // renvoie une 403 si le rôle n'est pas autorisé, sinon null
```

Chaque route (`instructors`, `resources`, `feedback`, `waitlist`, `match-requests`, et leurs sous-routes) appelle `requireRole()` en tête de handler avec la liste des rôles autorisés pour cette action précise (par exemple : lecture des instructeurs ouverte aux 3 rôles, mais re-upload de fichiers réservé à `SUPER_ADMIN` + `PEDAGOGIE`).

**Modèle de données** : voir §4 (`AdminUser`, `AdminRole`).

**Créer un compte** : script local `create-admin-user.js` (upsert d'un `AdminUser` par identifiant/mot de passe/rôle) :
```bash
node --env-file=.env create-admin-user.js <identifiant> <mot_de_passe> <SUPER_ADMIN|PEDAGOGIE|ADMINISTRATIF>
```
**Décision volontaire** : ce script n'est **pas commité** (ajouté à `.gitignore`) — il ne doit exister qu'en local, pour éviter qu'un identifiant/mot de passe passé en argument ne se retrouve dans l'historique Git par erreur. La gestion courante des comptes (créer/modifier/supprimer un compte PEDAGOGIE ou ADMINISTRATIF, une fois le premier `SUPER_ADMIN` créé) se fait ensuite depuis l'onglet "Comptes" de `/bleSseD` (voir §7terdecies), le script local ne sert qu'à amorcer le tout premier compte.

---

## 7undecies. Suivi des contrats instructeurs (panneau Pédagogie)

**Objectif** : permettre à la pédagogie de suivre, mois par mois, l'activité réelle de chaque engagement instructeur/matière/niveau (nombre d'élèves, nombre de séances données, montant reçu), sans dépendre d'un tableau externe.

**Modèle** : un `Contract` représente un engagement (instructeur + matière + niveau). Chaque mois suivi est une `ContractEntry` (élèves, séances, montant), unique par contrat et par mois — ressaisir un mois déjà existant met à jour l'entrée plutôt que d'en créer une nouvelle (upsert sur `(contractId, month)`).

**Interface** (`/pedagogie`, onglet "Contrats") :
1. Créer un contrat : choisir un instructeur, une matière, un niveau.
2. Depuis un contrat, ajouter/mettre à jour l'entrée du mois en cours (ou d'un mois passé) : nombre d'élèves, nombre de séances, montant reçu.
3. Consulter l'historique mensuel complet d'un contrat.

**Routes API** :
```
/api/bleSseD/contracts             # GET liste, POST création
/api/bleSseD/contracts/[id]        # GET détail, DELETE
/api/bleSseD/contracts/[id]/entries # POST — upsert de l'entrée du mois indiqué
```
Accès réservé à `SUPER_ADMIN` + `PEDAGOGIE` (`requireRole`, voir §7decies).

**Lien avec l'export CSV** : l'historique de contrats d'un instructeur fait partie de sa fiche exportable (voir §7duodecies).

---

## 7duodecies. Export CSV par instructeur

**Contexte** : la pédagogie avait besoin d'une vue d'ensemble par instructeur (infos de profil + historique de contrats) à consulter hors ligne ou à partager. Une première piste (upload de fichiers arbitraires par instructeur) a été écartée au profit d'un **export généré automatiquement**, plus simple et toujours à jour.

**Route** : `GET /api/bleSseD/instructors/[id]/export` — génère un fichier CSV (délimiteur `;`, pour une ouverture correcte dans Excel en français) combinant :
- les informations de profil de l'instructeur (nom, contact, type, niveaux, matières, statut, ville/commune, mode d'enseignement) ;
- l'historique complet de ses contrats et entrées mensuelles (élèves/séances/montant par mois).

Un BOM UTF-8 est ajouté en tête de fichier pour qu'Excel affiche correctement les accents. Le téléchargement est déclenché par un bouton "Télécharger la fiche" dans l'onglet Instructeurs de `/pedagogie`.

**Accès** : `SUPER_ADMIN` + `PEDAGOGIE` (mêmes rôles que la gestion des contrats).

---

## 7terdecies. Gestion des comptes et récupération de mot de passe

**Auto-gestion ("Mon compte")** : chaque panneau (`/bleSseD`, `/pedagogie`, `/administratif`) dispose d'un onglet "Mon compte" permettant à un compte connecté de changer son propre identifiant et/ou mot de passe, après vérification du mot de passe actuel.
```
PATCH /api/account   # vérifie le mot de passe actuel, met à jour username/passwordHash du compte connecté
```

**Gestion multi-comptes (SUPER_ADMIN uniquement)** : onglet "Comptes" de `/bleSseD`, permettant de créer, modifier (rôle, identifiant, réinitialiser le mot de passe) ou supprimer n'importe quel compte admin.
```
GET/POST /api/bleSseD/admin-users        # liste / création
PATCH/DELETE /api/bleSseD/admin-users/[id]  # modification / suppression
```

**Mot de passe oublié (SUPER_ADMIN uniquement)** : depuis `/bleSseD/login`, un lien "Mot de passe oublié ?" bascule vers un formulaire demandant l'identifiant, une **clé de récupération** (`ADMIN_RECOVERY_KEY`, secret stocké en variable d'environnement — en local dans `.env` et sur Vercel, **jamais partagé en clair, y compris dans cette documentation**), et un nouveau mot de passe. La comparaison de la clé se fait en temps constant (`timingSafeEqual`) pour éviter les attaques par mesure de temps. Depuis novembre 2026 : clé de 32 caractères minimum, limite globale d'essais et email d'alerte à chaque réinitialisation (§7quatervicies).
```
POST /api/bleSseD/forgot-password   # vérifie identifiant + ADMIN_RECOVERY_KEY, réinitialise le mot de passe si le compte est SUPER_ADMIN
```
Cette route est rate-limitée comme les routes de connexion (voir §7bis), et restreinte aux comptes `SUPER_ADMIN` — un compte PEDAGOGIE ou ADMINISTRATIF qui oublie son mot de passe doit passer par un SUPER_ADMIN (onglet Comptes), ce qui est volontaire : la clé de récupération est un mécanisme de dernier recours pour éviter un verrouillage total du compte le plus sensible, pas un flux self-service généralisé.

---

## 7quaterdecies. Bibliothèque v2 (étagère + classeur)

**Objectif** : remplacer la grille de cartes de `/bibliotheque` par une expérience plus parlante pour un élève — une étagère de livres pour choisir, un classeur à onglets pour lire — avec lecture en ligne (y compris sur téléphone) et téléchargement. Inspirations : une appli « Bookshelves » (étagère), un site d'archives à dossiers colorés (classeur), des timbres de collection (fiche).

**Accueil — l'étagère** (`/bibliotheque`, `BibliothequeClient.tsx`) :
- une étagère par matière (ou par type / par niveau, au choix), chaque ressource étant une tranche de livre à la couleur de sa matière ; titre vertical, étiquette de type (COURS, EXOS, VIDÉO, LIEN) ;
- étagères spéciales « Nouveautés » (ajouts des 45 derniers jours) et « Les plus consultées » (à partir de 3 ressources vues) ;
- recherche plein texte, filtre de niveau, bascule « Étagère / Liste » (la liste reste lisible pour qui a du mal avec les titres verticaux) ;
- fond : photo `public/images/bibliotheque/fond-etagere.jpg` (Unsplash, licence libre) sous un voile clair à 50 %, affichée via `next/image` (redimensionnée et compressée selon l'écran) ; si l'image manque, un mur en lambris dessiné en CSS prend le relais. ⚠️ La qualité demandée (70) doit figurer dans `images.qualities` de `next.config.ts` (voir §7quindecies), sinon Next.js 16 refuse l'image et c'est le lambris qui s'affiche. Textes posés sur la photo renforcés (halo clair, plaques derrière les noms d'étagère).

**Ouverture — le classeur** (`/bibliotheque/[key]`, page serveur + `ClasseurClient.tsx`) :
- le chapitre s'affiche comme un classeur sombre, un onglet coloré par document (ordre = `position`) ; changer d'onglet met à jour l'adresse (lien partageable vers le bon document) ;
- dossier ouvert : fiche d'index en police machine (référence, type, niveau, date d'ajout), description, lecture en ligne, bouton Télécharger, et sur ordinateur la liste « Dans ce classeur » ;
- lecture : PDF page par page avec plein écran (`PdfReader.tsx`, PDF.js 4.10 chargé depuis jsDelivr au moment de la lecture — les navigateurs Android n'affichent pas un PDF intégré) ; image affichée directement ; vidéo YouTube/Vimeo intégrée ; lien externe dans un nouvel onglet ;
- page rendue côté serveur avec titre/description propres (référencement), redirection permanente d'une ancienne URL par id vers l'URL par slug ; chaque ressource figure dans `sitemap.xml` (régénéré toutes les heures).

**Téléchargement** : `GET /api/resources/[key]/download` incrémente `downloadCount` puis redirige vers une URL R2 signée (5 min) avec `Content-Disposition: attachment` et un nom de fichier lisible — l'attribut HTML `download` est ignoré pour un fichier servi depuis un autre domaine. **Vues** : `POST /api/resources/[key]/view`, une fois par ressource et par session navigateur (la page GET ne compte rien, car les robots d'indexation la lisent aussi).

**Liens externes** : les adresses saisies sans `https://` (ex. « anglaisefacile.com ») étaient prises pour des pages du site (404). Elles sont normalisées (`normalizeExternalUrl`, seuls http/https acceptés) à l'enregistrement et à la lecture.

**Admin** (`LibraryManager.tsx`, onglet Bibliothèque des trois panneaux, avec les mêmes droits pour les trois rôles depuis octobre 2026) : couleurs des matières, création/modification/suppression des chapitres, rattachement d'une ressource à un chapitre et position dans le classeur (modifiables directement dans le tableau), compteurs vues/téléchargements, code de référence.

**Mise en production** (faite le 28/09/2026) : `npx prisma db push` sur Neon (URL directe) — l'avertissement sur les contraintes d'unicité `slug`/`refNumber` est sans risque, aucune ressource n'ayant de slug et `refNumber` étant auto-généré —, puis `scripts/backfill-resource-slugs.mjs` sur Neon (64 ressources), puis fusion de la branche `bibliotheque-v2` dans `main`.

**Points de vigilance rencontrés** :
- Après un changement de branche, `next dev` peut répondre 404 sur toutes les routes API (cache de développement corrompu) : `rm -rf .next` puis relancer.
- Tester sur téléphone en local exige que l'adresse du PC soit autorisée dans `allowedDevOrigins` (`next.config.ts`) ; sinon la page arrive sans JavaScript (menu inactif, contenus absents). Des jokers sur les plages privées (`10.*.*.*`, `192.168.*.*`, `172.*.*.*`) évitent de retoucher la config quand l'IP change. Sans effet en production.
- La lecture PDF lit le fichier directement sur R2 : la règle CORS du bucket photos doit autoriser `GET` depuis `educonnect-ci.org` (voir §7septies). En cas d'échec, le lecteur propose « Ouvrir le PDF » et « Télécharger ».

---

## 7quindecies. Comptes utilisateurs, corrigés, marché des instructeurs et forum

**Objectif** : donner un compte aux élèves, aux parents et aux instructeurs. Avec un compte :
- tous (élèves, parents, instructeurs) lisent et téléchargent les **corrigés** de la bibliothèque — le reste de la bibliothèque reste en libre accès ;
- tous participent au **forum** (questions des élèves, réponses de tous) ;
- les **instructeurs approuvés** accèdent en plus au **marché des annonces** (besoins des familles publiés par l'équipe) et à la **salle des profs** (forum entre instructeurs).

Décisions prises avec Michaël (29/09/2026) : annonces publiées **par l'équipe** (la règle « jamais de contact direct famille ↔ instructeur » est conservée) ; compte instructeur **lié à la fiche existante** et marché/salle des profs ouverts **seulement une fois la fiche approuvée** ; corrigés **rattachés aux documents/exercices** existants ; forum à **publication directe + signalement**.

### Comptes et session

- Modèle `User` (§4) : email unique (enregistré en minuscules), mot de passe scrypt (`lib/password.ts`, même format que les comptes admin), `role` (`ELEVE` / `PARENT` / `INSTRUCTEUR`), `emailVerifiedAt`, `instructorId` (compte instructeur ↔ fiche `Instructor`).
- **Session distincte de la session admin** : cookie httpOnly `user_session` (30 jours), signé en HMAC-SHA256 comme la session admin mais avec un préfixe propre (`lib/user-auth.ts`, compatible Edge) — un jeton utilisateur ne peut jamais passer pour un jeton admin, et inversement. Secret : `USER_SESSION_SECRET`, ou à défaut `ADMIN_SESSION_SECRET` (aucune nouvelle variable obligatoire).
- `lib/user-session.ts` (serveur) : `getCurrentUser(request)` relit le compte en base à chaque appel (un compte supprimé, non confirmé ou un instructeur suspendu perd l'accès immédiatement), `isApprovedInstructor()`, jetons d'email, limitation des tentatives.
- **Confirmation d'email obligatoire** avant la première connexion (lien valable 48 h). Depuis la correction du §7sedecies, le lien ouvre `/connexion?jeton=…` et l'adresse n'est confirmée **qu'avec le bon mot de passe** (`POST /api/compte/connexion` avec `confirmationToken`). L'ancien format `GET /api/compte/confirmer?jeton=…` redirige simplement vers cette page.
- **Jetons d'email** (`UserToken`) : seule l'empreinte SHA-256 est stockée, usage unique, un seul jeton actif par type ; mot de passe oublié valable 1 h.
- **Anti-bruteforce** : même table `LoginAttempt` que l'admin, avec un préfixe par usage (`compte:<ip>`, `oubli:<ip>`, `renvoi:<ip>`) — 5 essais / 15 min. Les routes « mot de passe oublié » et « renvoyer la confirmation » répondent pareil que l'email existe ou non.
- **Instructeurs** : le formulaire `/register-instructor` demande désormais un mot de passe et crée le compte avec la fiche (l'email de confirmation de candidature contient aussi le lien de confirmation du compte). Les instructeurs inscrits avant cette version créent leur accès depuis `/inscription` (profil « Instructeur ») avec **l'email de leur fiche** — la confirmation d'email prouve qu'ils en sont propriétaires. Depuis `/mon-compte`, un instructeur retrouve le lien de modification de sa fiche (`/modifier-profil/[token]`).
- **Middleware** : `/mon-compte` et `/espace-instructeur` redirigent vers `/connexion?suite=…` sans cookie valide (vérification de signature seulement ; les droits fins sont vérifiés par les API).
- Sur le forum, seuls le prénom et l'initiale du nom sont affichés (« Awa K. »), avec un badge Élève / Parent / Instructeur (badge Instructeur seulement si la fiche est approuvée).

### Corrigés

- Modèle `Correction` (un corrigé par document/exercice, `resourceId` unique). Fichier dans le **bucket R2 privé** `educonnect-private`, clé `corrections/<id>.<ext>` — jamais accessible par lien direct.
- `GET /api/corrections/[id]?mode=lecture` renvoie une URL signée (5 min) pour la lecture dans la page ; sans `mode`, redirige vers une URL signée de téléchargement. Compte connecté obligatoire.
- **Classeur** : un encadré « 🔒 Corrigé disponible » s'affiche sous le bouton Télécharger — « Lire le corrigé » / « Télécharger le corrigé » pour un compte connecté, « Se connecter / Créer un compte » sinon. `?corrige=1` dans l'URL ouvre directement le corrigé.
- **Étagère des corrigés** : `/bibliotheque/corriges` (lien depuis l'accueil de la bibliothèque), liste par matière, réservée aux comptes.
- **Admin** : colonne « Corrigé » dans l'onglet Bibliothèque (ajout par upload direct navigateur → R2 privé, aperçu, retrait). Supprimer une ressource efface aussi son corrigé.
- **Prérequis Cloudflare** : la règle CORS du bucket **privé** doit autoriser `PUT` (upload admin) et `GET` (lecteur PDF) depuis `educonnect-ci.org` — c'est déjà le cas d'après §7septies, à vérifier si l'ajout ou la lecture d'un corrigé échoue.

### Marché des instructeurs

- Modèles `MarketOffer` (titre, matière, niveau, classe, mode, ville/commune, rythme, rémunération indicative, description, statut `OPEN`/`FILLED`/`CLOSED`) et `MarketInterest` (instructeur positionné, message, statut `PENDING`/`SELECTED`/`DECLINED`, unique par annonce et instructeur).
- **Équipe** (onglet « Marché » de `/bleSseD` et `/administratif`, rôles `SUPER_ADMIN` + `ADMINISTRATIF`) : publie les annonces **sans coordonnées de la famille**, voit les instructeurs positionnés (WhatsApp, email, message), les retient ou les écarte. Retenir un instructeur lui envoie un email.
- **Instructeur approuvé** (`/espace-instructeur`) : annonces ouvertes (filtre « Mes matières »), bouton « Je suis intéressé(e) » avec message optionnel, onglet « Mes candidatures » avec leur état, retrait possible tant que la candidature est en attente.

### Forum

- Modèles `ForumThread` (espace `QUESTIONS` ou `SALLE_DES_PROFS`, matière et niveau optionnels, `replyCount`, `lastActivityAt`, `hidden`), `ForumPost`, `ForumReport`.
- `QUESTIONS` : **lecture publique** (indexable, titre de la question en métadonnées), écriture pour tout compte connecté. `SALLE_DES_PROFS` : lecture et écriture réservées aux instructeurs approuvés (non indexée).
- Publication immédiate ; anti-spam : 8 messages max par compte sur 10 minutes. L'auteur peut supprimer son sujet ou sa réponse ; tout compte peut signaler un message (une fois).
- **Modération** (onglet « Forum » de `/bleSseD` et `/pedagogie`) : signalements à traiter (masquer / classer sans suite) et derniers sujets (masquer / rétablir). Un message masqué disparaît du site mais reste en base.

### Fichiers

```
src/lib/user-auth.ts            # Cookie de session utilisateur (Edge + Node)
src/lib/user-session.ts         # getCurrentUser, droits, jetons d'email, anti-bruteforce
src/lib/user-emails.ts          # Emails : confirmation, mot de passe oublié, instructeur retenu
src/lib/market.ts, forum.ts     # Validation des annonces, règles d'accès du forum
src/components/compte/ui.tsx    # Styles et petits composants des pages de comptes, useAccount()
src/components/forum/shared.tsx # Auteur + badge, dates relatives
src/components/admin/MarketManager.tsx, ForumModeration.tsx, DocumentAccessLog.tsx
src/app/inscription, connexion, reinitialiser-mot-de-passe, mon-compte, espace-instructeur, forum, forum/[id], bibliotheque/corriges
src/app/api/compte/**                 # inscription, connexion, deconnexion, moi, confirmer, renvoyer-confirmation, mot-de-passe-oublie, reinitialiser, PATCH profil/mot de passe
src/app/api/corrections/**            # liste + fichier d'un corrigé (comptes connectés)
src/app/api/espace-instructeur/**     # annonces + candidature
src/app/api/forum/**                  # sujets, réponses, suppression, signalements
src/app/api/bleSseD/corrections/**, market-offers/**, market-interests/[id], forum
```

### Design des pages (fonds photo et transitions)

Les pages de cette section partagent un système visuel dans la continuité de l'accueil (or `#c9951a`, bleu nuit `#0d1b3e`, titres Cinzel), défini dans `src/components/compte/ui.tsx` :
- **`AuthShell`** (inscription, connexion, nouveau mot de passe) : écran partagé, photo sous un voile bleu nuit avec une phrase d'accroche et les avantages à gauche, formulaire à droite ; sur téléphone, la photo devient un bandeau que la carte du formulaire vient chevaucher.
- **`PageHero`** (mon compte, espace instructeur, forum) : grand bandeau photo sous un voile clair, carte flottante à droite (profil, chiffres clés), contenu qui chevauche le bas du bandeau. La page d'un sujet du forum utilise un bandeau sombre avec la question en titre.
- Cartes en verre dépoli, halos dorés qui dérivent lentement (`Glow`), avatars à initiales colorés selon le profil, icônes SVG en ligne (aucune dépendance), squelettes de chargement.
- **Transitions « fondantes »** (`globals.css`) : `animate-fade-blur` (flou → net + léger glissement, même esprit que `PageTransition`), `stagger` (apparition en cascade des cartes, délai via la variable CSS `--i`), `animate-drift`, `skeleton`. Toutes désactivées si l'appareil demande de réduire les animations (`prefers-reduced-motion`). Les **photos de fond restent immobiles** : un lent zoom (effet « Ken Burns ») avait été essayé puis retiré à la demande de Michaël (30/09/2026).
- L'étagère des corrigés reprend le fond photo de la bibliothèque (`fond-etagere.jpg`).
- Les cartes flottantes de ces pages utilisent `animate-float-y` (flottement vertical, **sans rotation**) ; la carte de l'accueil aussi depuis octobre 2026 (elle était penchée de -1° avec `animate-float`, et sa pastille dorée de 6°).

**Fondu entre les pages** (`src/components/PageTransition.tsx`, monté dans `layout.tsx`, s'applique à tout le site) :
- **Navigations internes** : au clic sur un lien interne, la page actuelle s'efface (animation CSS `pageLeave`, 220 ms), puis la navigation est lancée ; la nouvelle page apparaît avec `pageEnter` (450 ms). Ne sont pas interceptés : liens externes, nouvel onglet, `download`, routes `/api/**`, fichiers, et liens vers la page actuelle (changement de filtre ou d'ancre). Filet de sécurité : si la navigation n'aboutit pas, la page réapparaît au bout de 5 s.
- **Navigations complètes** (rechargement, `window.location` après connexion) : fondu natif du navigateur via `@view-transition { navigation: auto; }` (`globals.css`).
- Désactivé si l'appareil demande de réduire les animations.
- **Pièges rencontrés** : (1) une première version basculait des transitions CSS via `requestAnimationFrame` — quand le navigateur ne produit pas d'image (onglet en arrière-plan, appareil occupé), la nouvelle page pouvait rester invisible : d'où les `@keyframes`, qui démarrent sans dépendre des images affichées ; (2) animer un fort flou sur toute la page figeait l'animation pendant la construction de la nouvelle page (mesuré) : le flou est limité à 4 px ; (3) au repos, le conteneur ne porte **aucun** filtre ni transformation — l'ancienne version laissait `filter: blur(0px)`, ce qui dérègle les éléments `position: fixed` et `backdrop-blur` des pages.

**Photos** (`public/images/comptes/`, ~1,8 Mo au total, redimensionnées par `next/image`) — toutes gratuites sous [licence Unsplash](https://unsplash.com/license) (usage commercial libre, sans attribution obligatoire) :

| Fichier | Page | Photo Unsplash |
|---|---|---|
| `inscription.jpg` | Inscription | Classe, mains levées — Emmanuel Ikwuegbu (`M-4lFg1Xfag`) |
| `connexion.jpg` | Connexion, nouveau mot de passe | Élève qui écrit — Santi Vedrí (`O5EMzfdxedg`) |
| `mon-compte.jpg` | Mon compte | Jeunes diplômés — Nqobile Vundla (`zOt6a59k2BE`) |
| `espace-instructeur.jpg` | Espace instructeur, salle des profs | Enseignante devant sa classe — Emmanuel Ikwuegbu (`VC6MGt9ZoBA`) |
| `forum.jpg` | Forum | Étudiants avec ordinateurs, au Plateau à Abidjan — Iwaria Inc. (`vWqBjWbc_H4`) |

**Piège corrigé au passage (`next.config.ts`)** : depuis Next.js 16, `next/image` n'accepte par défaut que la qualité 75. Les fonds demandaient 70 et recevaient une erreur 400 — y compris le fond de l'étagère de la bibliothèque, qui affichait donc toujours le décor de secours en lambris au lieu de la photo. `images.qualities: [70, 75]` règle les deux.

### Mise en production

1. Pousser le schéma sur Neon **avant** de fusionner (nouvelles tables uniquement, aucune donnée existante touchée) : `DATABASE_URL="<url directe Neon>" npx prisma db push`.
2. Optionnel : ajouter `USER_SESSION_SECRET` sur Vercel (sinon `ADMIN_SESSION_SECRET` est utilisé).
3. Prévenir les instructeurs déjà inscrits (WhatsApp) qu'ils peuvent créer leur accès sur `/inscription` avec l'email de leur fiche.

---

## 7sedecies. Sécurité : audit d'octobre 2026 et corrections

Revue de toutes les routes API (66) et du middleware, faite le 01/10/2026 ; corrections livrées sur la branche `securite`. Ce qui était déjà solide : `requireRole` sur toutes les routes admin, en-tête de rôle non falsifiable, sessions admin/comptes séparées, scrypt, jetons d'email hachés à usage unique, forum sans email exposé ni HTML interprété.

**1. Grave — remplacement des fichiers d'un instructeur.** `POST /api/register-instructor/presign` (public) délivrait une URL d'envoi pour n'importe quel identifiant, y compris celui d'un instructeur existant ; ces identifiants étant publics (`/api/instructors`), n'importe qui pouvait remplacer la photo affichée, la CNI ou le CV d'un instructeur, et déposer des fichiers de taille illimitée sur R2. Corrections :
- refus (409) si l'identifiant appartient déjà à un instructeur ;
- taille obligatoire dans la demande (`size`), bornée (photo 5 Mo, CNI/CV 10 Mo, constantes `MAX_PHOTO_BYTES` / `MAX_DOC_BYTES` de `lib/r2.ts`) et **signée dans l'URL** (`ContentLength`) : R2 refuse un fichier d'une autre taille ;
- revérification côté serveur à la finalisation (`objectSize()`), fichier supprimé s'il dépasse ; même chose pour le re-upload via `/modifier-profil/[token]` ;
- 30 demandes d'URL par heure et par IP.

**2. Emails.** Les textes saisis (prénom, message, nom…) étaient insérés tels quels dans le HTML des emails — dont celui envoyé **à l'adresse saisie** lors d'une candidature instructeur, ce qui permettait d'envoyer des emails piégés depuis `notifications@educonnect-ci.org`. Tout passe désormais par `escapeHtml()` (`lib/user-emails.ts`). La demande de mise en relation relit le nom de l'instructeur en base (instructeur approuvé) au lieu de croire le navigateur. Les liens envoyés par email utilisent l'adresse officielle (`siteOrigin()` de `lib/site.ts` : `https://educonnect-ci.org` en production, variable `SITE_URL` possible) et plus l'adresse déduite de la requête. Les notifications partent toutes de `notifications@educonnect-ci.org`.

**3. Limitation par IP** (`rateLimit()` de `lib/rate-limit.ts`, table `LoginAttempt`, clés `rl:<usage>:<ip>`, nettoyage automatique des traces de plus de 2 jours) :

| Route | Limite |
|---|---|
| `/api/contact`, `/api/contact-message`, `/api/feedback` | 5 / heure |
| `/api/waitlist` | 10 / heure |
| `/api/compte/inscription` | 5 / heure |
| `/api/anglais/inscription` (§7novodecies) | 5 / heure |
| `/api/anglais/abonnements/[id]/paiement` | 10 / heure |
| `/api/anglais/nouveautes` | 20 / heure |
| `/api/anglais/application` (§7unvicies) | 5 / heure |
| `/api/anglais/progression` (POST, §7duovicies) | 300 / heure |
| `/api/register-instructor` | 10 / heure |
| `/api/register-instructor/presign`, `/api/instructors/edit/[token]/files/presign` | 30 / heure |

Longueurs maximales ajoutées sur ces formulaires. Une panne du compteur laisse passer la requête (le site ne doit pas tomber pour ça).

**4. Pré-détournement de compte.** Quelqu'un pouvait créer un compte avec l'email d'une autre personne (ou d'un instructeur sans compte) ; si la vraie personne cliquait sur le lien de confirmation reçu, le compte s'activait **avec le mot de passe de l'intrus** et la connectait directement — pour un instructeur, l'intrus obtenait ensuite le lien de modification de la fiche. Désormais le lien de confirmation ouvre `/connexion?jeton=…` et l'adresse n'est confirmée qu'en se connectant avec le bon mot de passe (`consumeEmailTokenFor()` vérifie que le jeton appartient bien au compte). La vraie personne qui ne connaît pas ce mot de passe passe par « Mot de passe oublié », qui confirme aussi l'adresse.

**5. Révocation immédiate des sessions.** Les sessions (7 jours admin, 30 jours comptes) restaient valables après suppression d'un compte, changement de rôle ou de mot de passe. Nouveau champ `sessionVersion` (AdminUser et User), inscrit dans le jeton (`v`) :
- admin : le middleware transmet `x-admin-id` et `x-admin-sv` ; `requireRole()` est devenu **asynchrone** (`await requireRole(...)`) et relit le compte en base — c'est le rôle en base qui fait foi ; version incrémentée au changement de mot de passe (`/api/account`, mot de passe oublié) et au changement de mot de passe ou de rôle par le super-admin ;
- comptes : `getUserFromToken()` compare la version ; incrémentée au changement de mot de passe (`/api/compte`, réinitialisation). La session en cours reçoit un nouveau cookie, les autres appareils sont déconnectés.
Les jetons émis avant la correction (sans `v`) valent version 0 : personne n'est déconnecté par la mise à jour.

**6. Messages d'erreur.** Les réponses 500 ne renvoient plus le message technique interne (`details: error.message`), seulement journalisé côté serveur.

**Non corrigé (faible)** : les compteurs de vues/téléchargements de la bibliothèque peuvent être gonflés artificiellement ; pas d'en-têtes de sécurité dédiés (CSP, X-Frame-Options) — le risque de « clickjacking » est limité par les cookies `SameSite=Lax`.

**Mise en production** : schéma modifié (`sessionVersion`) ⇒ `prisma db push` sur Neon avant la fusion dans `main`.

### Deuxième passe (02/10/2026, branche `securite-2`)

Nouvelle revue indépendante après la mise en ligne de la première. Pas de faille critique ; corrections du point haut et des points moyens, **sans changement de schéma** :

**7. Lien de modification visible par toute l'équipe (haute).** `GET /api/bleSseD/instructors` renvoyait la fiche complète, `editToken` compris, aux trois rôles : un compte ADMINISTRATIF (lecture seule) pouvait récupérer le lien `/modifier-profil/…` de chaque instructeur et modifier sa fiche, son WhatsApp ou ses fichiers, durablement (le jeton ne changeait jamais). Désormais :
- `editToken` n'est plus jamais renvoyé à l'équipe (`omit` Prisma sur la liste, le changement de statut et le remplacement de fichiers) ; ADMINISTRATIF ne reçoit pas non plus `cniUrl`/`cvUrl` ;
- bouton **« Nouveau lien »** (panneau `/bleSseD`, SUPER_ADMIN) → `POST /api/bleSseD/instructors/[id]/edit-link` : nouveau jeton, l'ancien lien cesse de fonctionner, le nouveau part par email à l'instructeur (`sendNewEditLinkEmail`) — l'équipe ne le voit jamais. L'instructeur le retrouve aussi dans « Mon compte ».

**8. Redirection après connexion.** `/connexion?suite=/\site.com` renvoyait vers un autre site après une vraie connexion (le navigateur lit `/\` comme `//`). `safeNext()` refuse antislash et caractères de contrôle et vérifie que l'URL reste sur le site.

**9. Fichiers d'un instructeur.** Le remplacement de la photo/CNI/CV depuis l'admin (`instructors/[id]/files` et `/presign`) est réservé à **SUPER_ADMIN** (l'API acceptait aussi PEDAGOGIE, contrairement à la règle du §7decies), avec taille signée et revérifiée comme pour les routes publiques (`uploadedFileError()` de `lib/r2.ts`, partagé avec `/modifier-profil`).

**10. Export CSV.** Une valeur commençant par `= + - @` (saisie dans le formulaire public) devenait une formule dans Excel : `csvEscape()` la préfixe d'une apostrophe. Conséquence visible : un numéro WhatsApp en `+225…` apparaît `'+225…` dans le tableur.

**11. Limites de tentatives.** Le code comptait les tentatives puis enregistrait la nouvelle : 50 requêtes simultanées passaient toutes. `startAttempt()` (`lib/rate-limit.ts`) enregistre d'abord puis compte (au plus `max` passent) ; une connexion réussie retire sa tentative (`release()`), seuls les échecs comptent. Utilisé par `rateLimit()`, les connexions admin (`/bleSseD/login`, `/dev_edco_si/.../login`), la clé de secours et les comptes (`startUserAttempt()` : connexion, mot de passe oublié, renvoi de confirmation).

**12. Comptes de l'équipe.**
- Mot de passe de **12 caractères minimum** (`adminPasswordError()` de `lib/password.ts`) à la création, au changement et via la clé de secours ; les mots de passe existants restent valables jusqu'au prochain changement. Identifiant limité à 50 caractères.
- Impossible de rétrograder ou supprimer le **dernier SUPER_ADMIN** (409), ni de supprimer son propre compte.

**13. Envois de l'inscription instructeur.** On pouvait obtenir des URL d'envoi sans jamais finir l'inscription, et la photo arrivait directement dans le bucket **public**. Désormais tout arrive dans `pending/<id>/` du bucket **privé** (`pendingKey()`), et n'est déplacé vers l'emplacement définitif (`moveObject()`) qu'à la création de la fiche ; en cas d'échec de la création, les fichiers déplacés sont supprimés. **Règle de cycle de vie R2 à créer une fois** (tableau de bord Cloudflare → R2 → bucket privé → Settings → Object lifecycle rules) : préfixe `pending/`, suppression après 1 jour.

**Reste à traiter (faible)** : l'inscription d'un compte révèle si un email est déjà inscrit (et le temps de réponse de la connexion aussi) ; la déconnexion n'invalide pas le cookie (seulement effacé du navigateur) ; vérification du mot de passe actuel sans limite ; pas de contrôle de l'en-tête `Origin` sur les requêtes POST ; comptes non confirmés jamais purgés (un email peut être « squatté ») ; coût scrypt par défaut ; signalements du forum sans limite, sujet signalé supprimable par son auteur ; `PATCH /api/instructors/edit/[token]` sans longueurs maximales ; pas d'en-têtes de sécurité (CSP, X-Frame-Options) ; `robots.txt` cite `/bleSseD` ; ~~`nodemailer` installé mais inutilisé~~ (désinstallé, §7quinvicies).

---

## 7septdecies. Vitrine : les autres espaces du site et contacts cliquables

Branche `vitrine` (octobre 2026). L'accueil (`src/app/page.tsx`) ne parlait que de la mise en relation ; il présente maintenant aussi les espaces ajoutés depuis.

- **Section « Plus qu'une mise en relation »** (`#decouvrir`, entre « Comment ça marche » et l'appel final) : quatre cartes cliquables (constante `DISCOVER`) vers la bibliothèque, les corrigés, le forum et l'espace instructeur, chacune avec une étiquette d'accès (« Accès libre », « Avec un compte », « Lecture libre », « Instructeurs »), puis deux boutons « Créer un compte » / « Se connecter ». Images allégées pour le mobile dans `public/images/vitrine/` (800 px de large, moins de 100 Ko), toutes reprises des photos Unsplash des pages comptes (licence Unsplash, voir §7quindecies) : `bibliotheque.jpg` ← `inscription.jpg` (Emmanuel Ikwuegbu), `corriges.jpg` ← `connexion.jpg` (Santi Vedrí), `forum.jpg` ← `forum.jpg` (Iwaria Inc.), `espace-instructeur.jpg` ← `espace-instructeur.jpg` (Emmanuel Ikwuegbu). Ne pas y mettre d'image dont la source et la licence ne sont pas connues (cas de `bibliotheque/hero.jpeg`, écartée pour cette raison).
- **Pied de page** sur quatre colonnes : nouvelle colonne « Explorer » (constante `EXPLORE_LINKS`) avec les liens vers toutes les pages publiques.
- **Contacts cliquables** : numéros en liens `tel:` (ouvrent le composeur du téléphone), adresse en lien `mailto:` (ouvre l'application de messagerie, Gmail sur Android) plus un lien « Écrire depuis Gmail » (fenêtre de rédaction de Gmail dans le navigateur, utile sur ordinateur), et un bouton « Enregistrer nos contacts » qui télécharge une fiche vCard (`public/educonnect.vcf`) que le téléphone propose d'ajouter au répertoire.
- **Nouvelle adresse de contact : `educonnect.ci@gmail.com`**, à la place de l'ancienne adresse personnelle, sur l'accueil et la page de confidentialité.
- Coordonnées centralisées dans `src/lib/contact.ts` (`CONTACT_EMAIL`, `CONTACT_PHONES`, `GMAIL_COMPOSE_URL`, `CONTACT_VCARD_PATH`) ; **la fiche `public/educonnect.vcf` reprend les mêmes valeurs et doit être modifiée en même temps.** Les données structurées (JSON-LD) de l'accueil incluent désormais l'email et les numéros (`contactPoint`).
- Les notifications envoyées à l'équipe partent toujours vers `ADMIN_NOTIFICATION_EMAIL` (variable Vercel), indépendante de l'adresse affichée.

## 7octodecies. Anglais technique : chapitre 1 gratuit

Branche `anglais-technique` (octobre 2026). Premier contenu des manuels bilingues d'anglais technique pour l'informatique (manuel A réseaux, cybersécurité et télécoms ; manuel B génie logiciel), conçus avec Claude et vendus plus tard sous la marque EduConnect.

- **`/anglais-technique`** (`src/app/anglais-technique/page.tsx`, page serveur) : présentation des deux manuels et liste des chapitres (constante `CHAPTERS`). Ajoutée au menu déroulant (`NAV_LINKS` de `SiteHeader.tsx`, après « Bibliothèque ») et au sitemap.
- **Chapitres** : chaque chapitre est une **page HTML autonome** dans `public/lecons/<dossier>/index.html` (styles, scripts et logo intégrés, aucune dépendance au reste du site), servie telle quelle par Vercel. Le logo de la page renvoie vers `/anglais-technique`. **Polices** : Ubuntu et Ubuntu Mono sont servies avec le chapitre (`public/lecons/<dossier>/fonts/` : `ubuntu.css`, 6 fichiers `.woff2` en caractères latins, licence), et non plus par Google Fonts, pour que la page s'affiche pareil hors connexion dans l'application mobile ; tout nouveau chapitre copie ce dossier et garde `<link rel="stylesheet" href="fonts/ubuntu.css">`. Le chapitre 1 (*Introducing Yourself and Your IT Background*, A1, 2 leçons) est **en accès libre** : c'est le produit d'appel.
- **Audios** : `public/lecons/<dossier>/audio/aNN.mp3`, un fichier par bouton (identifiant `data-id` dans la page). Voix enregistrées par le formateur ou voix de synthèse (une partie du chapitre 2, §7quatertricies) ; **le site ne dit nulle part** si une voix est réelle ou de synthèse (décision du 21/12/2026). La page ne lit jamais de voix de synthèse du navigateur : tant qu'un fichier manque, son bouton s'affiche en pointillés « audio en cours d'enregistrement » et s'active dès que le fichier est déposé (la page vérifie sa présence par une requête `HEAD`). Les enregistrements bruts sont nettoyés et convertis par Claude avant d'être déposés.
- La page enregistre ses préférences locales (onglet ouvert, brouillons, cases cochées) dans le `localStorage` du navigateur, préfixe `ec-ch01-`. Depuis le §7duovicies, si l'apprenant est connecté, elle envoie aussi son avancement au site (scores, cases « Je peux… », longueur du message).
- **À venir (chapitres payants)** : leçons et audios dans R2 privé servis par URL signée aux abonnés actifs, filigrane au nom de l'acheteur, enregistrement de la voix des apprenants. Les chapitres payants ne devront **pas** être placés dans `public/`, qui est accessible à tous. Les comptes apprenants et le paiement sont en place depuis le §7novodecies.

---

## 7novodecies. Anglais technique : inscriptions et abonnements (version pro)

Branche `abonnements-anglais` (octobre 2026), partie de `anglais-technique`. Les personnes intéressées par la version pro s'inscrivent (email, prénom, nom, études ou métier, manuel et formule), paient par Mobile Money, et l'équipe valide le paiement à la main en attendant un agrégateur (CinetPay, Kkiapay…).

**Formules** (`src/lib/english-plans.ts`, toutes à durée fixe) : Autonome 12 mois, Parcours guidé 3 mois, Sprint 3 semaines, Coaché 3 mois, pour le manuel A ou le manuel B. Les prix (`priceFcfa`) valent `null` tant qu'ils ne sont pas décidés : la formule s'affiche « bientôt disponible ». **Une formule n'ouvre que si son prix est fixé ET qu'au moins un numéro de paiement est configuré** (`ENGLISH_PAYMENT_NUMBERS`, format `WAVE=+225 …;ORANGE_MONEY=+225 …;MTN_MONEY=…;MOOV_MONEY=…`). Pour ouvrir : remplacer `null` par le montant, renseigner la variable sur Vercel, redéployer.

**Comptes** : nouveau rôle `APPRENANT` (badge « Apprenant » sur le forum, accès aux corrigés comme les autres comptes). Un compte existant (élève, parent, instructeur) peut aussi s'abonner sans changer de rôle. Les identifiants restent ceux des comptes du site (§7quindecies : email unique, mot de passe scrypt, confirmation d'email obligatoire).

**Parcours** :
1. `/anglais-technique/inscription` : manuel, formule, études/métier, case « nouveautés » ; sans session, prénom, nom, email, mot de passe. `POST /api/anglais/inscription` crée le compte `APPRENANT` et un abonnement `PENDING_PAYMENT` avec une référence `AT-XXXXXX`. Nouveau compte : email de confirmation dont le lien ramène, après connexion, sur « Mon abonnement » (`/connexion?jeton=…&suite=…` ; `ConnexionClient` respecte désormais `suite` après une confirmation). Compte déjà connecté : email avec les instructions de paiement. Email déjà utilisé sans session : refus (409, `ACCOUNT_EXISTS`) avec un lien « Se connecter » (pas de rattachement silencieux à un compte existant).
2. `/anglais-technique/mon-abonnement` (privée, middleware) : montant, numéros, référence ; l'apprenant déclare le moyen et l'identifiant de transaction (`POST /api/anglais/abonnements/[id]/paiement` → `PAYMENT_DECLARED`, alerte à `ADMIN_NOTIFICATION_EMAIL`).
3. Onglet **Anglais technique** de `/administratif` et `/bleSseD` (`EnglishSubscriptionsManager`, rôles `SUPER_ADMIN` et `ADMINISTRATIF`) : filtre par statut (par défaut « À vérifier »), recherche par référence, email, nom ou transaction. **Valider** → `ACTIVE`, dates calculées, email d'activation ; si l'apprenant a déjà un abonnement actif au même manuel (renouvellement), le nouveau démarre à sa fin. **Refuser** (motif obligatoire, envoyé à l'apprenant) → retour à `PENDING_PAYMENT`. **Annuler** sans email. Validation et refus sont des mises à jour conditionnelles : deux clics simultanés n'envoient qu'un email.
4. Renouvellement depuis « Mon abonnement » (bouton dans les 30 derniers jours ou après la fin) : nouvelle inscription, même parcours.

**Tâche quotidienne** (`vercel.json`, `GET /api/cron/anglais-abonnements` à 8 h UTC, soit 8 h à Abidjan) : passe en `EXPIRED` les abonnements arrivés à terme, envoie le rappel « fin dans une semaine » une seule fois (`reminderSentAt`, mise à jour conditionnelle), sauf si l'apprenant a déjà renouvelé. Vercel envoie `Authorization: Bearer <CRON_SECRET>` ; sans `CRON_SECRET` défini, la route refuse tout. Exemptée du mode maintenance. Test manuel : `curl -H "Authorization: Bearer <CRON_SECRET>" https://educonnect-ci.org/api/cron/anglais-abonnements`.

**Nouveautés** : l'équipe envoie une annonce (titre, message, lien facultatif : chemin du site ou `https://`) depuis l'onglet ; destinataires : comptes confirmés ayant au moins un abonnement et `englishNewsOptIn`. Envoi groupé Resend (`batch.send`, lots de 100), annonce enregistrée (`EnglishAnnouncement`). Chaque email porte un lien `/anglais-technique/nouveautes?u=<id>&s=<signature>` : signature HMAC-SHA256 de l'id avec `USER_SESSION_SECRET` (repli `ADMIN_SESSION_SECRET`), vérifiée en temps constant ; la désinscription demande un clic (POST), car certaines messageries ouvrent les liens pour les analyser. L'apprenant peut aussi changer ce choix dans « Mon abonnement ».

**Sécurité** : routes `/api/anglais/**` réservées au compte connecté (`getCurrentUser`) sauf l'inscription et la désinscription, limitées par IP (§7sedecies) ; longueurs maximales sur tous les champs ; textes saisis échappés dans les emails (`escapeHtml`) ; liens d'email via `siteOrigin()` ; aucun numéro de paiement en dur dans le dépôt public. **Le contenu payant n'est pas encore servi** : l'abonnement actif ouvrira l'accès aux chapitres dans R2 privé (§7octodecies, à faire).

**Mise en production** : `npx prisma db push` sur Neon avant la fusion (nouvelles tables et enums, nouvelle valeur `APPRENANT`) ; variables Vercel `CRON_SECRET` et, à l'ouverture, `ENGLISH_PAYMENT_NUMBERS`.

**Corrections après relecture** (branche `anglais-corrections`, octobre 2026, sans changement de schéma) :
- la déclaration de paiement est une mise à jour conditionnelle (statut encore en attente) : si l'équipe valide au même instant, l'abonnement activé n'est plus remis « à vérifier » (409 côté apprenant) ;
- `isPlan` / `isPaymentMethod` utilisent `Object.hasOwn` (« in » acceptait `constructor`, `toString`… et provoquait des 500) ; seuls les moyens de paiement configurés sont proposés et acceptés ;
- tâche quotidienne : `CRON_SECRET` comparé sur les longueurs en octets (un en-tête non ASCII provoquait une 500) ;
- annonces : enregistrées avant l'envoi (pas de double envoi si l'écriture échouait), lots Resend espacés de 0,6 s avec une nouvelle tentative, nombre de destinataires affiché = comptes confirmés seulement ;
- annulation par mise à jour conditionnelle.
- **À respecter quand les chapitres payants seront servis** : un renouvellement validé est `ACTIVE` avec un `startsAt` dans le futur ; l'accès doit vérifier `status = ACTIVE` **et** `startsAt <= maintenant < endsAt`, pas le statut seul.

---

## 7vicies. Tableau de bord des comptes du site (super-admin)

Branche `comptes-utilisateurs` (octobre 2026). Nouvel onglet **« Utilisateurs du site »** dans `/bleSseD` (l'ancien onglet « Comptes », qui gère les comptes de l'équipe, s'appelle désormais « Comptes de l'équipe »).

- **Chiffres** (sur l'ensemble des comptes, indépendants des filtres) : total et nouveaux comptes sur 30 jours, nombre d'élèves, de parents, d'instructeurs et d'apprenants (anglais technique), emails confirmés.
- **Liste** filtrable par type de compte, par email confirmé ou non, et par recherche (nom ou email) : nom, email (lien `mailto:`), type (et statut de la fiche pour un instructeur), classe ou études, activité (messages du forum, inscriptions à l'anglais technique), date d'inscription. 5 000 comptes au plus, les plus récents.
- **Récupérer les emails** : « Copier les emails » met les adresses de la liste affichée dans le presse-papiers, séparées par des virgules (à coller en « Cci ») ; « Exporter en CSV » télécharge la même liste (prénom, nom, email, type, email confirmé, classe/études, date), avec la même protection contre les formules Excel que l'export instructeur (§7sedecies).
- **API** : `GET /api/bleSseD/site-users` (`?role=`, `?verified=yes|no`, `?q=`, `?format=csv`), **réservée à `SUPER_ADMIN`** (`requireRole`), réponses `Cache-Control: no-store`. Composant `src/components/admin/SiteUsersManager.tsx`.
- **Usage des adresses** : la page de confidentialité indique que les données servent à la gestion des comptes et ne sont ni vendues ni partagées. Écrire aux inscrits pour le service (nouveautés du site, information) reste dans ce cadre ; pour des envois réguliers, prévoir un lien pour ne plus les recevoir, comme pour les annonces de l'anglais technique (§7novodecies).

---

## 7unvicies. Anglais technique : application mobile annoncée et liste d'attente

Branche `application-mobile` (novembre 2026). Michaël développe une application mobile d'anglais technique, prévue pour **février 2027**, en même temps que l'ouverture de la version pro. Le site devient un avant-goût : on y découvre les manuels, l'application servira à apprendre (hors connexion, enregistrement de la voix, rappels, progression, version pro).

- **Page `/anglais-technique`** : bloc « L'application EduConnect arrive » (février 2027, Android d'abord puis iPhone) entre la liste des chapitres et la version pro, avec le formulaire **« Prévenez-moi à la sortie »** (`src/components/anglais/AppWaitlistForm.tsx`). La section version pro indique « Ouverture en février 2027 ».
- **Un seul champ** : email ou numéro WhatsApp (`src/lib/app-waitlist.ts`). Un texte contenant `@` est traité comme un email (`normalizeEmail`, `EMAIL_RE`) ; sinon comme un numéro : espaces, points, tirets et parenthèses retirés, `00` en tête devient `+`, un numéro à 10 chiffres sans indicatif reçoit `+225`, puis 8 à 15 chiffres exigés (E.164).
- **API publique** `POST /api/anglais/application` : `rateLimit` 5 / heure / IP, contact enregistré dans `AppWaitlistEntry` (email et numéro uniques). Un contact déjà présent renvoie la même réponse qu'un nouveau : la liste ne peut pas être sondée.
- **Équipe** : dans l'onglet « Anglais technique » de `/administratif` et `/bleSseD`, bloc « Liste d'attente de l'application » : nombre de contacts, liste, « Copier les emails » (séparés par des virgules, pour un envoi en Cci) et « Copier les numéros » (un par ligne), « Retirer » (demande de suppression, erreur de saisie). API `GET /api/bleSseD/app-waitlist` et `DELETE /api/bleSseD/app-waitlist/[id]`, rôles `SUPER_ADMIN` et `ADMINISTRATIF`, `Cache-Control: no-store`.
- **Confidentialité** : la page `/confidentialite` précise que ce contact ne sert qu'à prévenir de la sortie, une seule fois. À la sortie, renseigner `notifiedAt` pour ne prévenir personne deux fois (à faire avec l'envoi, pas encore codé).
- **À vérifier avant de vendre dans l'application** : les règles de paiement de Google Play pour les contenus numériques (le paiement Mobile Money de la version pro est sur le site, §7novodecies).

**Mise en production** : `npx prisma db push` sur Neon avant la fusion (nouvelle table).

---

## 7duovicies. Anglais technique : progression séquentielle (étapes 1 à 3)

Branche `progression-anglais` (novembre 2026). Premières étapes du plan validé le 11/11/2026 : l'apprenant termine un chapitre avant de passer au suivant, et sa progression est enregistrée sur son compte. Les étapes suivantes (chapitres 2+ servis par une page qui vérifie la progression, test de positionnement) restent à faire.

**Règles** (`src/lib/english-chapters.ts`, partagé serveur / navigateur) :
- une **leçon est validée** à partir de **70 %** de bonnes réponses à ses exercices notés (`passingScore(max)` = 70 % arrondi au supérieur : 5 sur 6). **Seule la première réponse à chaque exercice compte** pendant une visite (la correction affiche la bonne réponse : un second essai serait toujours juste) ; recharger la page permet de recommencer, et seul le meilleur score est gardé ;
- un **chapitre est terminé** quand toutes ses leçons sont validées, ses cases « Je peux… » cochées (si `selfCheck`), son message écrit au nombre de mots demandé (`messageMinWords`) et son défi joué (si `challenge`) ;
- **verrous** (`isChapterUnlocked`) : le chapitre 1 est ouvert à tous ; à partir du chapitre 2, il faut un compte (gratuit, n'importe quel type) et avoir terminé le chapitre précédent ; un chapitre terminé reste ouvert pour réviser.
- La liste des chapitres (`CHAPTERS`, avec ces critères) est dans ce fichier : ajouter un chapitre = ajouter une entrée. Le chapitre 2 est en ligne depuis le §7sexvicies (10 exercices notés par leçon, donc 7 sur 10 pour valider).

**Données** : `EnglishLessonProgress` (une ligne par compte, chapitre et leçon) et `EnglishChapterProgress` (une ligne par compte et chapitre), voir §4. **Toutes les valeurs ne font que monter** : `src/lib/english-progress.ts` crée la ligne si besoin (`upsert` sans mise à jour), puis fait des mises à jour conditionnelles (`updateMany` « seulement si le nouveau score est plus grand », « seulement si la date n'est pas encore posée »). Deux envois qui arrivent dans le désordre ne peuvent donc ni baisser un score ni retirer une réussite (même principe que `startAttempt`, §7sedecies). Le serveur, et non la page, décide si une leçon ou un chapitre est terminé.

**API** `/api/anglais/progression` (compte connecté, `getCurrentUser`) :
- `GET` : progression de tous les chapitres (`summarizeChapter` : scores, critères, étapes faites / total pour la barre). 401 sans session.
- `POST` : `{ chapter, lessons: [{ lesson, score }], selfCheck, messageWords, challenge }`. Chapitre connu et en ligne, leçons existantes, scores entiers entre 0 et le nombre d'exercices de la leçon, sinon 400. Limite 300 / heure **par compte** (clé `progression-anglais:<id du compte>` : une classe derrière la même connexion ne partage pas la limite) ; la page envoie au plus une fois toutes les 1,5 s, seulement les leçons modifiées, et réessaie une minute plus tard si l'envoi échoue (429, panne). Réponse : la progression du chapitre.

**Page du chapitre** (`public/lecons/chapitre-01/index.html`) : le calcul du score déclenche un événement `ec-score` (leçon, score, nombre d'exercices) ; un second script, en bas de page, l'écoute ainsi que les cases marquées `data-can` (« Je peux… ») et le message marqué `data-chapter-message`, puis envoie l'avancement (regroupé, `keepalive` pour partir même si l'on quitte la page). Un défi de chapitre devra déclencher `document.dispatchEvent(new CustomEvent("ec-challenge"))`. Au chargement, un `GET` dit si l'apprenant est connecté : bandeau « progression enregistrée » avec barre et détail, ou, **seulement sur une réponse 401**, bandeau « connecte-toi pour garder ta progression » (lien `/connexion?suite=<page>`) ; une autre erreur (panne) n'affiche rien plutôt que de demander à tort de se connecter. Les cases et le message déjà remplis avant la connexion (gardés dans le navigateur) sont envoyés à la première visite connectée. **Tout futur chapitre doit reprendre ces trois marqueurs et ce script** (et mettre `CHAPTER` au bon numéro).

**Page `/anglais-technique`** : la liste des chapitres devient un composant client (`src/app/anglais-technique/ChapterList.tsx`) qui appelle `GET /api/anglais/progression` : barre de progression et détail des critères, badge « Terminé ✓ », bouton « Commencer / Continuer / Réviser », chapitres verrouillés avec cadenas et message (créer un compte, ou terminer le chapitre précédent).

**Limites connues** :
- **Le verrou n'est encore qu'affiché.** Tant que les chapitres sont des fichiers de `public/`, leur adresse directe reste ouverte à tous. La vraie protection viendra à l'étape 4 : chapitres 2+ servis par une page qui vérifie la progression (même mécanisme que la future version pro).
- **La progression est déclarée par le navigateur.** Un apprenant habile peut envoyer de faux scores et débloquer un chapitre gratuit plus tôt : sans conséquence tant que les chapitres sont gratuits. Pour une certification, les exercices devront être corrigés par le serveur.
- Les scores du chapitre 1 ne sont pas gardés dans le navigateur : les exercices faits sans être connecté ne sont pas récupérés après la connexion (les cases et le message, si).

**Mise en production** : schéma modifié (deux tables) ⇒ `npx prisma db push` sur Neon **avant** la fusion dans `main`.

## 7tervicies. Refonte de la page d'accueil (novembre 2026)

Branche `refonte-accueil`. L'accueil ne présentait presque que la mise en relation ; l'anglais technique et l'application n'y figuraient pas. Refonte visuelle inspirée des sites EdTech actuels (et des animations des modèles MotionSites), **réécrite dans le projet Next.js** (aucun fichier HTML exporté) : la logique ne change pas.

**Ce qui est conservé à l'identique** : les quatre requêtes Prisma de `src/app/page.tsx` (4 derniers instructeurs approuvés, nombre d'instructeurs, de matières, de mises en relation terminées), le rendu serveur (`force-dynamic`), les métadonnées, le JSON-LD `EducationalOrganization`, les ancres `#instructeurs`, `#decouvrir`, `#contact`, l'état vide « Aucun instructeur disponible pour le moment » et l'affichage « +N ». `SiteHeader`, `PageTransition`, les API et le schéma ne sont pas touchés.

**Structure** (`src/components/home/`, une section par composant) :
1. **`HomeHero`** (serveur) : slogan « Innovation for Academic Success », titre « Le bon tuteur, au bon moment. », boutons Trouver un tuteur / Devenir instructeur, trois garanties (instructeurs vérifiés, domicile ou en ligne, primaire à terminale). À droite, la photo `public/images/comptes/connexion.jpg` (Unsplash, Santi Vedrí, §7septdecies) en `next/image` chargée en priorité (`preload`), l'arc doré du logo et la carte de statistiques flottante (compteurs `AnimatedCounter`).
2. **`ServicesBento`** (`#decouvrir`) : grille « bento » (cartes de tailles différentes). Grande carte « Trouver un tuteur » (`#instructeurs`) avec les portraits des instructeurs et les filtres réels de `/trouver-un-tuteur` ; Bibliothèque, Exercices et corrigés, Forum, bandeau Espace instructeur. Les cinq services sont en ligne : leurs étiquettes disent qui y accède (« Accès libre », « Avec un compte », « Lecture libre », « Instructeurs validés »), pas de « Bientôt disponible ».
3. **`TechEnglishSection`** (`#anglais-technique`, fond bleu nuit) : cartes Manuel A (réseaux, cybersécurité, télécoms) et Manuel B (génie logiciel), points forts (A1 → B2, bilingue, audio, chapitre 1 gratuit, application). **Tout vient de `CHAPTERS`** (`src/lib/english-chapters.ts`, lu sans modification) : le bouton « Commencer le chapitre 1 gratuit » et l'extrait audio n'apparaissent que si le chapitre 1 est en ligne et gratuit, et le nombre de chapitres en ligne se met à jour seul. **`AudioSample`** (client) joue trois vrais enregistrements de la leçon 1 (`a07`, `a06`, `a09` : *networking*, *computer science*, *web developer*), un seul à la fois ; l'onde ne bouge que pendant la lecture.
4. **`HowItWorks`** + **`StepsTimeline`** (client) : trois étapes. L'étape 03 dit le vrai fonctionnement (l'équipe EduConnect fait l'intermédiaire). Une ligne dorée se dessine **au fil du défilement** (variable CSS `--p` mise à jour au plus une fois par image, `requestAnimationFrame`) et chaque pastille s'allume quand la ligne l'atteint ; la ligne ne recule pas, et l'écoute du défilement s'arrête une fois la ligne complète.
5. **`AppSection`** (`#application`) : l'application de février 2027 (§7unvicies), badges « Février 2027 » et « Bientôt disponible », maquette de téléphone **dessinée en CSS et signalée comme indicative**, et le formulaire de liste d'attente existant (`AppWaitlistForm`, API inchangée). Section au tutoiement, comme ce formulaire.
6. **`FinalCta`** : Trouver un tuteur, Devenir instructeur, Créer un compte, lien Se connecter.
7. **`HomeFooter`** (`#contact`, fond bleu nuit) : coordonnées de `src/lib/contact.ts` (téléphones, email, Gmail, fiche vCard), Facebook et chaîne WhatsApp, liens Explorer (avec Anglais technique), Mon compte, Le projet (Suggestions, Soutenir, Confidentialité). Copyright à l'année en cours (« © 2026 EduConnect CI. Tous droits réservés. », coquilles corrigées).

**Couleurs** : jetons ajoutés dans `@theme` de `globals.css`, mesurés sur le logo et alignés sur le code existant : `navy-950` #081633, `navy-900` #0d1b3e, `navy-700` #1e3a5f, `gold-500` #c9951a, `gold-300` #e2a349, `gold-700` #8a6510, `cream-50` #faf8f2, `line` #eee6d3 (classes `bg-navy-900`, `text-gold-700`…). **Contrastes** : le doré `#c9951a` sur blanc n'atteint que 2,7 (il faut 4,5 pour du texte) ; texte doré sur fond clair = `gold-700` (5,3), texte sur bouton doré = `navy-900` (6,3), doré sur fond bleu nuit = `gold-300` (8,2).

**Polices** : Cinzel pour les titres, **Geist** pour le texte de l'accueil seulement (classe `font-sans` sur la page ; `globals.css` impose encore Arial au `body` des autres pages).

**Animations** (CSS et IntersectionObserver, aucune dépendance ajoutée) : apparition mot par mot du titre et fondu du visuel en **CSS pur** (`animate-fade-blur` avec délais : rien à attendre du JavaScript pour afficher le hero, contrairement à l'ancien hero sous `ScrollReveal`) ; arc doré qui se trace une fois (`animate-draw`, `pathLength="1"`) ; sections suivantes avec `ScrollReveal` ; survols discrets (élévation, flèches) ; barres sonores (`animate-sound-bar`) pendant la lecture. Photos immobiles, cartes flottantes droites, aucun filtre ni transformation laissé actif sur un conteneur de page. `prefers-reduced-motion` : tout s'affiche d'emblée (bloc commun de `globals.css`, et `StepsTimeline` affiche la ligne complète).

**Détails techniques** : la racine de la page passe de `overflow-hidden` à `overflow-x-clip` (coupe les décors qui débordent sans créer de zone de défilement, qui empêchait l'en-tête de rester collant) ; `scroll-mt-*` sur les ancres pour qu'elles ne passent pas sous l'en-tête. Photos des instructeurs (R2) en `<img>` simple : `next/image` demanderait de déclarer le domaine R2 dans `next.config.ts`.

**Vérifié** : `tsc`, ESLint sur les fichiers de l'accueil, `npm run build` ; captures en production locale à 1440, 768 et 390 px de large, et en mouvements réduits ; tous les liens de la page répondent (200, ou redirection vers la connexion pour `/espace-instructeur`), audios compris.

**Points laissés en l'état (hors périmètre)** : le bouton de `AppWaitlistForm` garde un texte blanc sur doré (contraste 2,7), à corriger avec la page `/anglais-technique` ; pas de page « mentions légales » (seulement la confidentialité) ; menu ☰ unique à toutes les tailles (`SiteHeader`, commun à tout le site) ; ancien code `MarketingStyles.tsx`, `public/marketing/css|js` inutilisé (garder `public/marketing/images/`, qui contient les logos).

## 7quatervicies. Sécurité : audit de l'administration de novembre 2026

Branche `securite-admin`. Revue en lecture seule du middleware, des 41 routes `/api/bleSseD/**`, des pages `/bleSseD`, `/pedagogie`, `/administratif` et du flux de récupération. **Aucune faille critique ni élevée** ; les corrections du §7sedecies sont toutes en place (rôles vérifiés par `await requireRole` sur chaque route, en-tête `x-admin-role` écrasé par le middleware, cookies HttpOnly/Secure/SameSite signés, `sessionVersion`, `editToken` jamais renvoyé, aucun `error.message` envoyé au navigateur). Trois points corrigés :

**1. Clé de secours** (`forgot-password/route.ts`). Le nombre d'essais n'était limité que **par adresse IP** (5 par quart d'heure) : un attaquant qui change d'IP sans arrêt pouvait essayer des clés sans fin, et rien ne prévenait d'une réinitialisation.
- **Limite globale** en plus de la limite par IP : 20 échecs par heure toutes IP confondues (compteur `recover:global` de `startAttempt`). Contrepartie : si quelqu'un épuise cette limite, la récupération légitime attend une heure (en dernier recours, le mot de passe se change aussi en base avec `create-admin-user.js`).
- **Clé de 32 caractères minimum** : plus courte (ou absente), la route refuse toute récupération et l'écrit dans les journaux Vercel. Générer une clé : `openssl rand -base64 32`, à mettre dans `.env` **et** sur Vercel.
- **Email d'alerte** à `ADMIN_NOTIFICATION_EMAIL` à chaque réinitialisation réussie (`sendAdminRecoveryAlert` de `src/lib/user-emails.ts` : compte, date, adresse IP). Une alerte qu'on n'attendait pas = la clé a fuité : la changer tout de suite.

**2. Envois de fichiers de l'équipe** (bibliothèque et corrigés : `resources/presign`, `resources`, `corrections/presign`, `corrections`). Contrairement aux envois publics, aucune taille maximale n'était imposée et `resourceId` n'était pas vérifié (nom de fichier libre dans le bucket public, et possibilité d'écraser le fichier d'une ressource existante). Désormais, comme pour les envois publics (§7sedecies) :
- identifiant au format UUID et **pas encore utilisé** (une URL d'envoi n'est jamais délivrée pour un fichier existant) ;
- **taille signée** dans l'URL (`ContentLength`, `MAX_LIBRARY_BYTES` = 10 Mo, la valeur déjà annoncée par le formulaire), puis **revérifiée** à la création avec `uploadedFileError()` (un fichier trop lourd est supprimé de R2) ;
- `LibraryManager` envoie la taille du fichier et refuse d'emblée un fichier de plus de 10 Mo.

**3. Identifiant d'un compte admin** (`admin-users/route.ts`). À la création, l'identifiant était enregistré avec ses éventuels espaces au début ou à la fin, et la connexion (qui cherche l'identifiant exact) échouait ensuite. Il est maintenant nettoyé (`trim()`) et doit faire de 1 à 50 caractères, comme à la modification.

**Points restants de l'audit** (gravité moyenne ou faible, voir §9.3) — *journal des CNI/CV, emails du forum et `mailto:` traités au §7septvicies* : course possible sur le dernier SUPER_ADMIN (`admin-users/[id]`) ; compteurs de connexion à préfixer (`login-admin:`, `login-team:`, `recover:`), limite par identifiant, refus si la base est en panne ; limitation des essais sur le mot de passe actuel dans `/api/account` ; scrypt calculé même pour un identifiant inconnu (temps de réponse) ; déconnexion qui invalide la session côté serveur ; contrôle `Origin` sur les requêtes qui modifient ; liens des annonces d'anglais limités au site ; bornes de longueur et de format sur quelques champs admin (contrats, ressources, chapitres).

## 7quinvicies. Mise à jour des dépendances (novembre 2026)

Branche `maj-dependances`, après un `npm audit` qui signalait 29 alertes (1 critique, 15 élevées, 13 moyennes). Tri fait selon ce qui tourne **en production** (reçoit des requêtes de visiteurs) et ce qui ne sert que sur le PC ou pendant la compilation :
- **Next.js 16.2.9 → 16.4.6** (critique, en production) : plus de vingt failles corrigées, dont un contournement du middleware avec Turbopack, des exécutions de code à distance dans l'optimisation d'images (`next/image`) et une exposition de cookies HttpOnly sur le runtime Edge (celui du middleware). `eslint-config-next` suit la même version. Version **exacte** dans `package.json` (sans `^`), comme avant : une mise à jour de Next se décide, elle ne doit pas arriver seule.
- **`nodemailer` et `@types/nodemailer` désinstallés** : aucun fichier ne les utilisait (les emails passent par Resend) ; 14 alertes en moins.
- **Prisma 7.8.0 → 7.10.1** (`prisma`, `@prisma/client`, `@prisma/adapter-pg`, gardés à la même version comme le recommande Prisma). Aucun changement de schéma : rien à pousser sur Neon.
- **`npm audit fix`** (sans `--force`) pour les outils de développement (ESLint, Tailwind/PostCSS, browserslist…).

**Restent 3 alertes « élevées »**, toutes dues à `effect`, utilisé par l'outil en ligne de commande Prisma (`@prisma/config`) pour lire `prisma.config.ts`. Il ne tourne jamais en production. Ne **pas** lancer `npm audit fix --force` : il redescendrait Prisma en version 6 et casserait le projet. Attendre une version de Prisma qui embarque `effect` ≥ 3.22.1.

**Avertissement** à garder en tête : les SDK AWS (R2) demanderont **Node 22** à partir de janvier 2027 ; le PC est en Node 20. Fait en décembre 2026 : passage à Node 26 (§7tertricies).

## 7sexvicies. Anglais technique : chapitre 2 en ligne

Branche `chapitre-02` (27 novembre 2026). Le chapitre 2, *Building Correct English Sentences* (commun aux deux manuels, A1 → A2, 2 leçons : *Our team's laptops* et *It doesn't work!*, défi *Sentence builder* de 60 secondes), est mis en ligne **gratuitement**, avant que tous ses audios soient enregistrés.

- **Page** : `public/lecons/chapitre-02/index.html`, page autonome comme le chapitre 1 (§7octodecies), `localStorage` préfixe `ec-ch02-`. Personnages du chapitre 2 et suivants : Erica Touré, Fulgence Youl, Ange-Evelyne Guédé (Lagos) et Michael Koffi (organisateur) ; le chapitre 1 garde Aya, Yao, Ngozi et Kwame.
- **Audios** : `public/lecons/chapitre-02/audio/aNN.mp3` (79 au total, a01–a79). 37 sont en ligne au départ ; les autres boutons restent en pointillés « en cours d'enregistrement » et s'activent dès que leur fichier est déposé (vérification par `HEAD`), sans toucher à la page. Huit répliques sont en voix féminine : a32, a36, a39, a69, a71, a73, a75, a77.
- **Progression** (§7duovicies) : la page reprend les trois marqueurs et le script du chapitre 1 avec `CHAPTER = 2` : événement `ec-score` (seule la première réponse compte), cases `data-can` (8 « Je peux… »), messages `data-chapter-message` (leçon 1 et leçon 2 : le plus long des deux compte), et le défi joué jusqu'au bout (fin des 60 s) déclenche `ec-challenge`. Dans `CHAPTERS` : 10 exercices notés par leçon, message de 40 mots, défi obligatoire.
- **Accès** : sur `/anglais-technique`, le chapitre 2 s'ouvre une fois le chapitre 1 terminé, avec un compte gratuit (verrou affiché, §7duovicies). Son adresse directe reste ouverte à tous, comme prévu tant que les chapitres sont dans `public/`.
- **Illustrations** (branche `chapitre-02-images`, 8 décembre 2026) : dessins cartoon 2D faits dans Canva (kit de marque EduConnect), exportés en PNG puis convertis en WebP dans `public/lecons/chapitre-02/img/` (portraits 192 px, scènes 1 280 px, environ 160 Ko en tout). Les portraits des quatre personnages remplacent les initiales de l'appel vidéo. Sous le vocabulaire de la leçon 1, une image à toucher (`figure[data-hotspots]`, zones `.hot` placées en pourcentages pour suivre la taille de l'écran) affiche le mot, sa traduction et son exemple, et joue l'audio du bouton correspondant du tableau (même gestion des audios pas encore enregistrés). Après les cinq règles, un exercice « Décris l'image » (*there is / there are*, non noté, ne compte pas dans la progression).
- **Nettoyage des audios** : le script du skill (`traiter_audio.py`) coupait parfois un son court au début ou à la fin d'une phrase (le « s » de *storage*, la dernière consonne de *a bit*, *internship*…) : il ne gardait que les passages de voix d'au moins 100 ms. Il garde désormais les sons d'au moins 60 ms situés à moins de 0,35 s de la voix (les clics de bouche, plus courts, restent coupés). Dix audios du chapitre 1 ont été refaits avec ce script : a09, a12, a14, a49, a51, a65, a68, a71, a73, a77.

## 7septvicies. Sécurité : suites de l'audit admin, lot 1 (données sensibles)

Branche `securite-admin-2` (28 novembre 2026). Premier des trois lots des « points restants » du §7quatervicies : ce que l'équipe voit des données personnelles.

**1. Journal des consultations des CNI et CV** (`instructors/[id]/document/route.ts`). Jusqu'ici, rien ne disait qui avait ouvert la pièce d'identité d'un instructeur. Désormais :
- chaque ouverture écrit une ligne `DocumentAccessLog` (compte, rôle, instructeur, type, IP, date) **avant** d'envoyer le fichier ; si l'écriture échoue, le document n'est pas montré (réponse 503) : pas de consultation sans trace ;
- le journal n'a **pas de relation** vers `AdminUser` ni `Instructor` : il survit à la suppression d'un compte (l'identifiant est recopié) ;
- lecture : `GET /api/bleSseD/document-access-logs`, **SUPER_ADMIN seul** (200 dernières lignes), affichée sous la liste des comptes dans l'onglet « Comptes » de `/bleSseD` (`src/components/admin/DocumentAccessLog.tsx`). Une consultation inattendue = un compte de l'équipe peut-être utilisé par quelqu'un d'autre : changer son mot de passe (ce qui incrémente `sessionVersion`).

**2. En-têtes de la route des documents.**
- `Cache-Control: no-store, private` : ni le navigateur ni un intermédiaire ne gardent de copie d'une pièce d'identité ;
- `X-Content-Type-Options: nosniff` et **liste blanche des types** (PDF, JPEG, PNG, WebP) : un fichier d'un autre type est servi en téléchargement (`application/octet-stream`, `attachment`), jamais affiché. Un fichier HTML ou SVG déguisé en CNI ne peut donc pas exécuter de script dans le navigateur de l'équipe, sur l'adresse du site ;
- nom de fichier de `Content-Disposition` réduit à `[A-Za-z0-9_.-]`.

**3. Emails du forum réservés au SUPER_ADMIN** (`forum/route.ts`, `ForumModeration.tsx`). La modération (rôle PEDAGOGIE) recevait les emails des auteurs et des signaleurs, inutiles pour masquer un message. La route ne les envoie plus qu'au SUPER_ADMIN (rôle lu par `getRoleFromHeaders` après `requireRole`) ; l'interface affiche alors seulement le nom et le rôle.

**4. Liens `mailto:` encodés** (`src/lib/mailto.ts`, `mailtoHref()`). Dans `/bleSseD` (demandes, suggestions, liste d'attente), `/administratif` et `SiteUsersManager`, une adresse saisie par un visiteur était collée telle quelle après `mailto:` : `x@y.ci?bcc=autre@z.com&body=…` aurait ajouté un destinataire caché ou un texte au message. `mailtoHref()` encode tout sauf `@`.

**Base** : nouveau modèle ⇒ `npx prisma db push` en local, puis **sur Neon avant la fusion dans `main`** (sinon la consultation d'une CNI renvoie 503 en production).

## 7octovicies. Application mobile : connexion (API mobile, étape 3)

Branche `api-mobile` (décembre 2026). Première partie de l'API de l'application Android EduConnect (dépôt séparé `educonnect-mobile`, Capacitor). L'application n'accède jamais à la base : elle passe par `/api/mobile/**`.

- **`POST /api/mobile/login`** (`src/app/api/mobile/login/route.ts`) : email + mot de passe → `{ token, expiresAt }`. Mêmes règles que `/api/compte/connexion` : **compteur d'échecs partagé** (scope `compte`, 5 par IP sur 15 minutes), email confirmé obligatoire (sinon 403 `EMAIL_NOT_VERIFIED` ; la confirmation se fait sur le site, par le lien reçu).
- **`GET /api/mobile/me`** (`src/app/api/mobile/me/route.ts`) : en-tête `Authorization: Bearer <jeton>` → compte (id, email, prénom, nom, rôle) et abonnements **actifs** (`ACTIVE` et `endsAt` à venir : manuel, formule, fin). 401 si le jeton est absent, invalide, expiré ou révoqué.
- **Jeton** (`src/lib/user-auth.ts`) : même format et même secret que le cookie `user_session` (charge utile signée HMAC-SHA256 avec `sub`, `role`, `v` = `sessionVersion`, `exp`), mais **préfixe signé `mobile-session.`** au lieu de `user-session.` : un jeton mobile n'est jamais accepté comme cookie, et inversement. Durée : **90 jours**. Révocation : changer le mot de passe incrémente `sessionVersion` et invalide tous les jetons (site et application). La déconnexion dans l'application efface seulement le jeton du téléphone (pas de liste de jetons en base).
- **Lecture du compte** (`getMobileUser` dans `src/lib/user-session.ts`) : mêmes contrôles que le cookie (compte existant, email confirmé, `sessionVersion`), mais uniquement depuis l'en-tête `Authorization`, jamais depuis le cookie.
- **CORS** (`src/lib/mobile-api.ts`) : l'application affiche ses écrans depuis l'origine `https://localhost`. Les routes mobiles autorisent cette origine seule (plus `http://localhost:5173` hors production, serveur de développement de l'application), sans cookies, en-têtes `Authorization` et `Content-Type`, et répondent aux requêtes `OPTIONS` (« preflight »). Réponses en `Cache-Control: no-store`.
- **Limite connue** : en mode maintenance, le middleware répond 503 sans en-têtes CORS ; l'application affiche alors « serveur injoignable ».
- **Base** : aucun changement de schéma.
- Les paquets de chapitres : §7novovicies. La progression : §7tricies.

## 7novovicies. Application mobile : paquets de chapitres sur R2 (étape 4)

Branche `paquets-chapitres` (décembre 2026, partie de `api-mobile` et de `polices-chapitres`). L'application Android télécharge chaque chapitre sous forme d'un **paquet** (zip) pour le lire hors connexion.

- **Paquet** : zip de `public/lecons/chapitre-NN/` avec `index.html`, `audio/*.mp3`, `fonts/*` (obligatoire), `img/*.webp` (illustrations de la page, depuis le 8 décembre 2026), `vocab.json` (vocabulaire, obligatoire depuis l'étape 6, §7untricies), `speaking.json` (exercices d'oral, obligatoire depuis l'étape 7, §7duotricies), et plus tard `images/*.webp` (images du vocabulaire). Les `.aac` / `.m4a` (fichiers de travail) sont exclus. Les fichiers déjà compressés (mp3, woff2, webp) sont stockés sans recompression, plus rapides à ouvrir sur le téléphone.
- **Fabrication** : `node --env-file=.env scripts/build-chapter-package.mjs <numéro> [--dry-run]`. Le zip est **reproductible** (fichiers triés, date fixe, bibliothèque `fflate` en dépendance de développement) : à contenu identique, empreinte SHA-256 identique. Si l'empreinte n'a pas changé, le script s'arrête sans rien envoyer. Sinon il passe à la version suivante, envoie le zip dans le **bucket privé** sous `chapters/chapitre-NN/vN.zip` (une clé par version, jamais écrasée), puis met à jour le manifeste `src/data/mobile-chapters.json` (`id`, `version`, `key`, `size`, `sha256`). **Ensuite : committer le manifeste et déployer** (l'API lit le manifeste du déploiement). `--dry-run` fabrique et vérifie le zip sans rien envoyer ni écrire.
- **`GET /api/mobile/chapters`** (`src/app/api/mobile/chapters/route.ts`) : liste des chapitres présents dans le manifeste **et** en ligne dans `CHAPTERS` (`href` non nul). Titre, niveau, leçons et accès (`free` / `pro`) viennent de `CHAPTERS` (une seule source de vérité) ; version, taille et empreinte, du manifeste. Chaque chapitre accessible reçoit une **URL signée de 15 minutes** (`getPresignedReadUrl`). Un chapitre pro sans abonnement actif est renvoyé `locked: true`, sans URL. Pas de jeton obligatoire : les chapitres gratuits se téléchargent sans compte. Limite : 120 appels par heure et par IP (réponse 429 avec les en-têtes CORS).
- **Choix du bucket privé pour tous les paquets**, gratuits compris (décision du 05/12/2026) : un seul bucket, rien de listable publiquement, et l'application passe de toute façon par l'API pour connaître les versions.
- **Chapitres pro** : aucun pour l'instant. Règle provisoire : tout abonnement actif ouvre les chapitres pro ; à préciser par manuel quand ils existeront.
- **Prérequis Cloudflare** : la règle CORS du bucket **privé** contient une deuxième règle `GET` seul depuis `https://localhost` (origine de l'application), ajoutée le 05/12/2026 à côté de la règle existante (site et `localhost:3000`, `PUT`/`GET`/`HEAD`). Sans elle, l'application ne peut pas lire le zip téléchargé.
- **Publier une nouvelle version d'un chapitre** : modifier la page dans `public/lecons/`, lancer `build-vocab.mjs` (§7untricies) et `build-speaking.mjs` (§7duotricies) puis ce script, committer la page, `vocab.json`, `speaking.json` **et** le manifeste, déployer. L'application propose « Mettre à jour » dès que la version du manifeste dépasse la sienne. Les anciennes versions restent sur R2 (quelques Mo) : on peut les effacer à la main quand plus aucune application ne les télécharge.
- **Base** : aucun changement de schéma.

## 7tricies. Application mobile : progression synchronisée (étape 5)

Branche `progression-mobile` (décembre 2026, partie de `chapitre-01-programme`). L'élève retrouve la **même progression** sur le site et dans l'application Android : mêmes tables (`EnglishLessonProgress`, `EnglishChapterProgress`), mêmes règles (70 %, critères de fin, §7duovicies).

- **`GET /api/mobile/progress`** (`src/app/api/mobile/progress/route.ts`) : jeton Bearer → `{ chapters }`, progression de tous les chapitres (`readAllProgress`, même réponse que `GET /api/anglais/progression`). 401 sans jeton valable.
- **`POST /api/mobile/progress`** : `{ chapter, lessons: [{ lesson, score }], selfCheck, messageWords, challenge }`, **même format que les pages du site** → `{ chapter }` (état du chapitre sur le compte). Enregistré par `recordProgress` : le serveur garde le meilleur résultat, ne retire jamais une réussite et décide lui-même si une leçon ou le chapitre est terminé. Un envoi en double ou en retard ne fait donc jamais reculer : l'application peut renvoyer sans risque l'état complet d'un chapitre (c'est ce qu'elle fait, depuis sa boîte d'envoi hors connexion).
- **Vérification partagée** : `parseProgressReport()` (`src/lib/english-progress.ts`) contrôle le corps de la requête (chapitre en ligne, leçons existantes, scores entre 0 et le nombre d'exercices, message limité à 2 000 mots) pour les deux routes ; `/api/anglais/progression` l'utilise aussi désormais (comportement inchangé). Erreur ⇒ 400 ; l'application retire alors ce chapitre de sa boîte d'envoi au lieu de réessayer indéfiniment.
- **Limite** : 300 envois par heure **et par compte** (`startAttempt`, clé `rl:progression-mobile:<id>`), sans l'IP, qui change sans cesse sur le réseau mobile. Réponse 429 avec les en-têtes CORS : l'application réessaie plus tard.
- **Côté application** (dépôt `educonnect-mobile`, `docs/comptes-rendus/etape-05.md`) : progression d'abord enregistrée sur le téléphone, boîte d'envoi gardée hors connexion, envoi groupé, fusion « meilleur des deux » à la connexion. La progression faite sans compte rejoint le premier compte connecté sur le téléphone ; la déconnexion envoie ce qui attend puis efface la progression du téléphone.
- **Pages des chapitres** : inchangées. Dans l'application, leur propre envoi vers `/api/anglais/progression` échoue sans bruit ; c'est l'application qui écoute leurs événements (`ec-score`, `ec-challenge`, cases `data-can`, message `data-chapter-message`).
- **Base** : aucun changement de schéma.

## 7untricies. Application mobile : vocabulaire (étape 6)

Branche `vocabulaire-mobile` (décembre 2026, partie de `progression-mobile`). L'application affiche les mots de chaque chapitre et des cartes mémoire. Le site lui fournit un fichier `vocab.json` par chapitre, dans le paquet.

- **Une seule source : la page.** `node scripts/build-vocab.mjs <numéro>` lit les tableaux `<table class="vocab">` de `public/lecons/chapitre-NN/index.html` et écrit `vocab.json` à côté. On ne modifie jamais ce fichier à la main.
- **Contenu** : `{ chapter, lessons: [{ number, title }], words: [{ id, lesson, term, fr, example, audio }] }`. `id` est le `data-id` du bouton d'écoute (`a01`) ; `audio` vaut `null` tant que le `.mp3` n'existe pas (l'application n'affiche alors pas de bouton d'écoute). `image` et `alt` s'ajouteront avec les images Canva.
- **Ne pas renuméroter les `data-id` d'un chapitre en ligne** : l'application s'en sert pour retrouver les révisions de l'élève. Un nouveau mot prend un numéro libre.
- **Contrôles** : une ligne mal formée, un identifiant en double ou une leçon sans titre arrêtent le script. `build-chapter-package.mjs` refait l'extraction et refuse un `vocab.json` absent ou périmé.
- **Après un nouvel audio ou une correction** : `build-vocab.mjs`, puis `build-chapter-package.mjs`, puis commit et déploiement.
- **État au 14/12/2026** : chapitre 1, 26 mots, tous avec audio ; chapitre 2, 25 mots dont 13 avec audio (manquent `a41` à `a52`, toute la leçon 2).
- **Base et API** : aucun changement. Les révisions restent sur le téléphone.

---

## 7duotricies. Application mobile : studio voix (étape 7)

Branche `studio-voix` (décembre 2026, depuis `main`). L'application a un « Studio voix » : l'élève s'enregistre sur les exercices d'oral des chapitres et compare avec le modèle. Le site lui fournit un fichier `speaking.json` par chapitre, dans le paquet. Les enregistrements restent sur le téléphone : rien n'est envoyé au site.

- **Une seule source : la page.** `node scripts/build-speaking.mjs <numéro>` lit les sections dont l'en-tête est « Speaking practice » (une par leçon) et écrit `speaking.json` à côté de la page. On ne modifie jamais ce fichier à la main.
- **Contenu** : `{ chapter, exercises: [{ id, lesson, title, instructions, seconds, model: { text, audio }, cards: [{ en, fr }] }] }`. `id` vaut `l1`, `l2`… (numéro de la leçon). `seconds` vient de `data-timer` du chrono, sinon de « N secondes » dans le `<h2>`. `model.audio` vaut `null` tant que le `.mp3` du bouton `.say` du modèle n'existe pas. `cards` vient de `var DECKS = {…}` du script de la page (lu comme du JSON, jamais exécuté) ; chaque carte doit être « phrase anglaise. phrase française. ».
- **Outils communs** : `scripts/lib/html.mjs` (`toText`, `splitLessons`), partagé avec `scripts/lib/vocab.mjs`.
- **Contrôles** : une section sans titre, consigne, durée ou modèle, ou une carte impossible à couper en deux, arrêtent le script. `build-chapter-package.mjs` refait l'extraction et refuse un `speaking.json` absent ou périmé (comme `vocab.json`).
- **Après une correction d'une section d'oral, des cartes ou un nouvel audio de modèle** : `build-speaking.mjs`, puis `build-chapter-package.mjs`, puis commit et déploiement.
- **État au 15/12/2026** : chapitre 1, 2 exercices (30 s et 45 s), modèles `a40` et `a79` avec audio ; chapitre 2, 2 exercices de 30 s avec 5 cartes chacun, modèles `a40` et `a78` sans audio. Paquets : version 4 pour les deux chapitres.
- **Base et API** : aucun changement.

---

## 7tertricies. Passage à Node 26 (décembre 2026)

Branche `maj-node-26` (18/12/2026). Node 20 n'est plus maintenu depuis le 30/04/2026 et Vercel l'a retiré le 01/10/2026 ; la production tournait en Node 24.

- **Pourquoi 26 et pas 24** : Node 26 est LTS depuis octobre 2026 et maintenu jusqu'en **avril 2029** (Node 24 : avril 2028). C'est la version par défaut de Vercel pour les nouveaux projets, et celle installée sur le PC (nvm). Node 26 est la dernière version du rythme « deux versions par an » : à partir de Node 27, une seule version par an.
- **Compatibilité vérifiée** (champ `engines` des dépendances) : Next 16.4.6 demande Node ≥ 20.9, Prisma 7.10.1 accepte ≥ 24 ; `pg`, `tsx`, `ts-node`, TypeScript sans contrainte bloquante. Les SDK AWS (R2), qui demanderont Node 22 en janvier 2027, sont couverts.
- **La version est fixée à trois endroits, qui doivent être d'accord** :
  - **PC** : `.nvmrc` (contient `26`) ; dans le dossier du projet, `nvm use` choisit la bonne version.
  - **Projet** : `"engines": { "node": "26.x" }` dans `package.json`. Vercel lit ce champ, et il **l'emporte** sur le réglage du tableau de bord (*Settings → Build and Deployment → Node.js Version*), qui peut rester à 24 sans effet.
  - **Types** : `@types/node` passe de `^20` à `^26` (les définitions TypeScript des fonctions de Node).
- **Scripts d'installation bloqués par npm** : le npm livré avec Node 26 (11.21) n'exécute plus par défaut les scripts `preinstall`/`postinstall` des dépendances (protection contre les paquets piégés). `npm install` affiche donc un avertissement pour `prisma`, `@prisma/engines`, `esbuild` et `unrs-resolver`. **Sans conséquence** : c'est déjà le comportement de Vercel (d'où le `prisma generate` explicite du script `build`, §7sexies), et le moteur de schéma de Prisma est présent. Ne pas lancer `npm install-scripts approve --all` sans raison.
- **Vérifications faites** sous Node 26.14 après `rm -rf node_modules && npm ci` : `npx prisma generate`, `npx tsc --noEmit`, `npm run build`, `npx prisma db push` sur la base locale (« already in sync »), `ts-node` (seed), et `npm run dev` (`/`, `/anglais-technique`, `/api/mobile/chapters`, `/sitemap.xml` en 200). Aucun changement de schéma : rien à pousser sur Neon.
- **Déploiement *Preview* vérifié** (20/12/2026) : les journaux Vercel affichent « Skipping build cache since Node.js version changed from "24.x" to "26.x" » (une seule fois) et l'avertissement « Due to "engines"… Node.js Version "26.x" will be used instead ». Après la fusion, mettre aussi le tableau de bord sur 26.x pour faire disparaître cet avertissement. L'avertissement npm `Unknown env config "cache-dir"` vient de l'environnement de Vercel (le projet n'a pas de `.npmrc`) : rien à faire.
- **Fusion** : un commit (§7duotricies) avait été poussé sur `main` entre-temps ; le commit Node 26 a été rejoué par-dessus (`git rebase origin/main`) avant la fusion `--ff-only`.

## 7quatertricies. Anglais technique : fin des audios du chapitre 2 (voix de synthèse)

Branche `chapitre-02-audios-fin` (21/12/2026). Les 42 audios manquants du chapitre 2 sont déposés : a32, a36, a39 (voix féminines du dialogue de la leçon 1) et a40 à a78 (fin de la leçon 1 et toute la leçon 2). Le chapitre a ses **79 audios**.

- **Voix de synthèse, choix de Michaël** : ces 42 fichiers ont été produits par une voix de synthèse (MP3 24 kHz, 48 kbit/s, silences numériques), et non enregistrés au téléphone. Michaël a choisi de les publier tels quels. **Règle du 21/12/2026 : le site ne précise nulle part si les voix sont réelles ou de synthèse.** Les mentions ont donc été retirées : l'accueil (`TechEnglishSection.tsx`, « Enregistrées par de vraies voix, sans synthèse vocale » devient « Une prononciation britannique à écouter pour chaque mot et chaque phrase ») et la consigne du vocabulaire des chapitres 1 et 2 (« enregistrée par ton formateur »). Le chapitre 3 suit la même règle. La page ne lit toujours pas de voix de synthèse du navigateur : un audio absent reste en pointillés.
- **Traitement** (fait par Claude) : pas de débruitage (aucun bruit de fond) ; silences de début et de fin raccourcis (0,2 s gardée avant la voix, 0,3 s après, seuil −50 dB) ; volume ramené à −18 LUFS, crête à −1,5 dBTP (loudnorm en deux passes), comme les audios déjà en ligne ; MP3 mono 44,1 kHz, 96 kbit/s.
- **Application mobile** : `vocab.json` et `speaking.json` du chapitre 2 sont régénérés (ils indiquent quels audios existent). La page du chapitre 1 a aussi changé (consigne du vocabulaire). Il reste à refaire les paquets (`node --env-file=.env scripts/build-chapter-package.mjs 2`, puis `… 1`), à committer `src/data/mobile-chapters.json` et à déployer (§7novovicies).

---

## 8. Historique de conception (pour contexte)

Le projet a démarré comme deux choses séparées : une vitrine statique HTML/CSS/JS, et une app Next.js indépendante pour la gestion des instructeurs. Elles ont été fusionnées dans un seul projet Next.js pour simplifier le déploiement et la maintenance. Le design a ensuite évolué d'un thème sombre "glassmorphism" chargé vers un style plus sobre (fond blanc, moins de sections), avec un header unique simplifié (logo + menu hamburger) partagé entre toutes les pages sauf l'admin, resté en thème sombre.

Une authentification par mot de passe unique a ensuite été ajoutée devant `/admin` (voir section 7bis), fermant la faille de sécurité la plus urgente identifiée en section 7.

Le stockage des fichiers uploadés (photos, CNI, CV) a ensuite été migré du disque local vers Cloudflare R2 (voir section 7ter), condition nécessaire pour un futur déploiement sur une plateforme à système de fichiers éphémère comme Vercel.

Le formulaire d'auto-édition (`/modifier-profil/[token]`) a ensuite été complété pour permettre le remplacement de la photo/CNI/CV, pas seulement des champs texte (voir section 7quater).

Un domaine (`educonnect-ci.org`) a ensuite été acheté et vérifié sur Resend, levant le mode sandbox et permettant l'envoi d'emails transactionnels vers n'importe quel destinataire (voir section 7quinquies).

Les quatre pages orientées utilisateur (vitrine, trouver-un-tuteur, register-instructor, modifier-profil) ont ensuite reçu un passage de modernisation front-end : mise en page plus dynamique sur la vitrine (carte de vérification en hero, cartes instructeurs en portrait éditorial), filtres collants sur trouver-un-tuteur, zones de glisser-déposer réutilisables (`FileDropzone`) pour tous les uploads de fichiers, et alignement du thème de modifier-profil (auparavant sombre, résidu de l'ancien design) sur le reste du site.

Le projet a ensuite été déployé sur Vercel avec une base Neon en production, derrière un mode maintenance activable par variable d'environnement (`MAINTENANCE_MODE`) pour préparer l'ouverture au public sans exposer un site inachevé. Deux fonctionnalités ont été ajoutées à cette occasion : un formulaire de suggestions (`/suggestions`, stocké en base et visible dans un nouvel onglet admin) et une page de soutien financier (`/soutenir`, liens Mobile Money).

Un bug critique est apparu à l'ouverture au public : les fonctions serverless de Vercel refusent toute requête dépassant 4,5 Mo, ce qui bloquait les inscriptions depuis smartphone (photo + CNI + CV dépassant facilement cette limite). Les trois formulaires d'upload (`register-instructor`, admin, `modifier-profil`) ont été migrés vers un upload direct navigateur → R2 via URLs présignées (`getPresignedUploadUrl` dans `lib/r2.ts`), l'API ne recevant plus que les métadonnées et vérifiant l'existence des fichiers sur R2 avant d'enregistrer les changements en base. La validation des dimensions de photo (auparavant faite côté serveur en lisant les octets) a été déplacée côté navigateur (`lib/image-utils.ts`), le serveur ne voyant plus les fichiers bruts.

Une protection anti-bruteforce a ensuite été ajoutée sur `/api/bleSseD/login` (voir section 7bis), suite à un audit de sécurité ayant confirmé l'absence de mot de passe en dur et l'expiration correcte des sessions, mais révélé l'absence totale de limitation des tentatives de connexion.

Une page de confidentialité et un email de notification à l'approbation d'un profil instructeur ont ensuite été ajoutés (voir section 7octies), deux points relevés lors d'une revue de suggestions plus large portant aussi sur le filtrage par niveau, l'analytics, un système de notation, et un pipeline de vérification automatique.

Le filtre par niveau (collège/lycée) a ensuite été ajouté sur `/trouver-un-tuteur`, en complément du filtre par matière déjà existant (le champ `levels` existait déjà en base mais n'était pas exploité côté recherche).

Le panneau admin a ensuite été renommé de `/admin` vers `/bleSseD` (page et toutes les routes API associées, voir section 7bis), pour réduire sa découvrabilité par des scans automatisés — l'authentification restant la vraie protection, ce renommage n'est qu'une couche supplémentaire.

Une liste d'attente par matière a ensuite été ajoutée (`WaitlistEntry`) : quand une recherche sur `/trouver-un-tuteur` ne renvoie aucun instructeur, un petit formulaire "Être alerté(e)" apparaît à la place du message vide, et les inscriptions sont consultables dans un nouvel onglet admin.

Des filtres plus fins ont ensuite été ajoutés sur `/trouver-un-tuteur` : mode d'enseignement (à domicile / en ligne / les deux), ville et commune (liste fixe pour Abidjan et ses environs). À cette occasion, le niveau `PRIMAIRE` a été ajouté (en plus de collège/lycée), ainsi qu'un nouveau type d'instructeur `REPETITEUR_PROFESSIONNEL` pour ceux qui enseignent comme activité professionnelle sans être étudiant ni professeur en établissement. Ces champs sont saisis à l'inscription et modifiables via `/modifier-profil/[token]` ; les instructeurs déjà inscrits avant ce changement ont été invités par WhatsApp à mettre leur profil à jour (aucune migration automatique de données n'étant possible pour un champ obligatoire sans valeur par défaut pertinente).

Une bibliothèque de contenus pédagogiques a ensuite été ajoutée (`Resource`, page publique `/bibliotheque`) : documents et exercices (PDF/image, hébergés sur R2) ou vidéos et liens externes (YouTube/Vimeo, pas d'upload vidéo), classés par matière et niveau, gérés depuis un nouvel onglet admin. Le contenu est pour l'instant ouvert à tous sans restriction par compte, faute de système de compte parent/élève (voir §9.1) — une restriction par matière suivie pourra être ajoutée une fois ce prérequis construit.

Une refonte visuelle a ensuite été appliquée sur plusieurs pages : fonds d'écran photographiques sur les sections héro de l'accueil, `/trouver-un-tuteur`, `/register-instructor` et `/bibliotheque` (images statiques dans `public/images/`), animation de flottement sur la carte de statistiques de l'accueil (`@keyframes float` dans `globals.css`), et remplacement du favicon par défaut de Next.js par le vrai logo EduConnect.

Un travail de référencement (SEO) a ensuite été mené dans son ensemble : sitemap, robots.txt, métadonnées par page, Open Graph, données structurées, et vérification du site sur Bing Webmaster Tools et Google Search Console (voir §7novies pour le détail).

Le mot de passe admin unique a ensuite été remplacé par un système multi-comptes à trois rôles (`SUPER_ADMIN`/`PEDAGOGIE`/`ADMINISTRATIF`), chacun avec son propre panneau et son propre périmètre d'accès (voir §7decies) — un besoin apparu avec la croissance de l'équipe, où toutes les personnes n'ont ni besoin ni vocation à avoir accès à l'ensemble des fonctions (fichiers CNI/CV, suggestions, liste d'attente). À cette occasion, un suivi mensuel des contrats instructeur/matière/niveau (élèves, séances, montant reçu) a été ajouté pour la pédagogie (voir §7undecies), avec un export CSV par instructeur combinant profil et historique de contrats (voir §7duodecies) — remplaçant une première piste envisagée (upload de fichiers arbitraires par instructeur), jugée moins adaptée au besoin réel. Un mécanisme de récupération de mot de passe pour le compte `SUPER_ADMIN` a également été mis en place, via une clé de récupération secrète (voir §7terdecies), pour éviter tout risque de verrouillage total de l'accès admin.

Le lien WhatsApp du footer de la vitrine a ensuite été mis à jour : il pointait auparavant vers un numéro personnel (`wa.me/...`) et redirige désormais vers la chaîne WhatsApp officielle d'EduConnect.

La bibliothèque a ensuite été entièrement repensée (v2, voir §7quaterdecies) : accueil en étagère de livres colorés par matière, ouverture des ressources dans un classeur à onglets par chapitre, lecture en ligne compatible mobile (PDF page par page, vidéos intégrées) et téléchargement direct, avec de nouvelles données (chapitres, couleurs des matières, slugs, compteurs de vues et de téléchargements) et un onglet d'administration commun aux trois panneaux. Le travail a été mené sur une branche séparée (`bibliotheque-v2`), testé en local sur ordinateur et téléphone, puis fusionné dans `main` après la mise à jour du schéma Neon.

Des comptes utilisateurs ont ensuite été ouverts aux élèves, aux parents et aux instructeurs (voir §7quindecies), avec trois nouveautés : des corrigés rattachés aux documents de la bibliothèque et réservés aux membres (le reste restant en libre accès), un marché d'annonces où l'équipe publie anonymement les besoins des familles et où les instructeurs approuvés se positionnent, et un forum d'entraide (questions des élèves, salle des profs entre instructeurs) modéré par signalement. Le travail a été mené sur la branche `espaces-comptes`. Ces nouvelles pages ont ensuite reçu un habillage plus moderne (photos libres de droits en fond, cartes en verre dépoli, apparitions en fondu et en cascade), vérifié par captures d'écran sur ordinateur et téléphone ; à cette occasion, la photo de fond de l'étagère, jusque-là jamais affichée à cause d'un réglage de qualité d'image refusé par Next.js 16, a été rétablie.

Un audit de sécurité complet a ensuite été mené (voir §7sedecies) : il a révélé une faille grave (remplacement possible des fichiers d'un instructeur via la route publique d'envoi de fichiers) et plusieurs faiblesses (emails non échappés, absence de limite sur les formulaires publics, pré-détournement de compte, sessions non révoquées), toutes corrigées sur la branche `securite`. Une deuxième revue indépendante, une fois ces corrections en ligne, a trouvé le lien secret de modification des instructeurs exposé à toute l'équipe admin, ainsi que plusieurs faiblesses moyennes (redirection après connexion, rôles sur les fichiers, export CSV, limites contournables par rafale, envois d'inscription orphelins) : corrigées sur la branche `securite-2`.

La vitrine a ensuite été complétée (voir §7septdecies) pour présenter la bibliothèque, les corrigés, le forum et l'espace instructeur, avec des contacts cliquables (appel, email, fiche contact à enregistrer) et une nouvelle adresse de contact, `educonnect.ci@gmail.com`.

Le rôle ADMINISTRATIF a ensuite reçu les mêmes droits que SUPER_ADMIN et PEDAGOGIE sur la bibliothèque (ajout, modification et suppression des documents, chapitres et corrigés, couleurs des matières) : routes `/api/bleSseD/resources/**`, `chapters/**`, `corrections/**` et `subjects/[id]` ouvertes aux trois rôles, onglet Bibliothèque de `/administratif` en mode édition.

Les manuels d'anglais technique pour l'informatique ont ensuite fait leur entrée sur le site (voir §7octodecies) : page `/anglais-technique` dans le menu, chapitre 1 gratuit en page autonome avec audios enregistrés (aucune voix de synthèse). Une version pro a suivi (§7novodecies, branche `abonnements-anglais`) : inscription avec études ou métier, formules à durée fixe, paiement Mobile Money déclaré par l'apprenant et validé par l'équipe en attendant un agrégateur, rappel automatique une semaine avant la fin et annonces des nouveaux contenus.

Un tableau de bord des comptes du site a ensuite été ajouté au panneau super-admin (voir §7vicies) : chiffres par type de compte, liste filtrable, copie des emails et export CSV.

La progression séquentielle de l'anglais technique a ensuite commencé (voir §7duovicies) : progression enregistrée par compte, envoyée par la page du chapitre, barres de progression et chapitres verrouillés sur `/anglais-technique`.

Michaël a ensuite annoncé une application mobile d'anglais technique pour février 2027 ; le site en est l'avant-goût et recueille une liste d'attente (§7unvicies).

La page d'accueil a ensuite été entièrement refondue (§7tervicies, branche `refonte-accueil`) : services en grille, section dédiée à l'anglais technique avec un extrait audio, application de février 2027 et sa liste d'attente, nouvelles couleurs en jetons mesurés sur le logo, contrastes corrigés.

Un audit de sécurité de l'administration a suivi (§7quatervicies, branche `securite-admin`) : aucune faille grave ; clé de secours renforcée (limite globale, 32 caractères, alerte email), taille des fichiers de l'équipe signée et revérifiée, identifiants admin nettoyés. Puis mise à jour des dépendances (§7quinvicies) : Next.js 16.4.6, Prisma 7.10.1, `nodemailer` retiré.

Le chapitre 2 a ensuite été mis en ligne gratuitement (§7sexvicies), ses audios ajoutés au fur et à mesure de leur enregistrement ; dix audios du chapitre 1 ont été refaits (consonnes finales coupées par le nettoyage).

Les suites de l'audit de l'administration ont commencé par les données sensibles (§7septvicies, branche `securite-admin-2`) : journal des consultations des CNI/CV, en-têtes `no-store`, emails du forum réservés au SUPER_ADMIN, `mailto:` encodés.

L'application mobile a ensuite reçu ses premières routes : connexion par jeton (§7octovicies), puis les paquets de chapitres sur R2 (§7novovicies). Chaque chapitre est zippé de façon reproductible, envoyé dans le bucket privé et décrit dans un manifeste versionné ; l'application le télécharge par URL signée, vérifie son empreinte et le lit hors connexion. La progression est ensuite synchronisée avec le compte (§7tricies) : mêmes tables et mêmes règles que le site, envoi depuis une boîte d'envoi hors connexion.

Le vocabulaire des chapitres est ensuite extrait automatiquement des pages (`vocab.json`, §7untricies) pour les cartes mémoire de l'application.

Les exercices d'oral le sont aussi (`speaking.json`, §7duotricies), pour le studio voix de l'application.

Le projet est passé à Node 26 LTS en décembre 2026 (§7tertricies), version fixée dans `.nvmrc` et `package.json` pour que le PC et Vercel restent d'accord.

Reste à traiter : l'analytics, le système de notation, et le pipeline de vérification automatique.


---

## 9. Fonctionnalités à développer

Fonctionnalités identifiées comme nécessaires au bon fonctionnement et à la croissance de l'application. La liste d'attente par matière, les filtres mode/ville/commune, la bibliothèque de contenus pédagogiques, la refonte visuelle, le référencement (SEO), le système admin multi-rôles (comptes, contrats, export CSV, récupération de mot de passe), la bibliothèque v2 et les comptes utilisateurs (corrigés, marché, forum) ont depuis été développés (voir §8, §7decies à §7quindecies) ; ce qui suit reste à faire.

### 9.1 Croissance (augmenter les inscriptions)

- **Relier les demandes aux comptes parents.** Les comptes existent désormais (§7quindecies), mais une demande de mise en relation reste anonyme (email ressaisi à chaque fois). Étape suivante : pré-remplir la demande quand le parent est connecté et lui montrer le suivi de ses demandes dans `/mon-compte`, puis permettre à l'équipe de créer une annonce du marché directement depuis une demande.
- **Lien parent ↔ enfant** entre comptes (un parent suit l'activité de son enfant), et notifications (email/WhatsApp) quand quelqu'un répond à une question du forum.
- **Système de parrainage.** Un code de parrainage pour les parents ou instructeurs satisfaits — solution peu coûteuse, adaptée à un contexte où le bouche-à-oreille est probablement déjà le principal canal d'acquisition.

### 9.2 Expérience utilisateur

- **Notifications WhatsApp automatiques**, en plus de l'email — dans le contexte ivoirien, WhatsApp est probablement le canal le plus consulté par les utilisateurs. Un message automatique du type "Votre candidature a été approuvée" ou "Vous avez une nouvelle demande" via l'API WhatsApp Business serait plus fiable que l'email, surtout tant que la réputation du domaine Resend reste jeune (voir §7octies).
- **Badge de vérification à plusieurs niveaux**, au lieu d'un simple statut approuvé/suspendu — par exemple "Profil vérifié" (CNI/CV validés) vs "Profil vérifié + expérience confirmée" (références vérifiées par appel). Rassure les parents sur la qualité et différencie les meilleurs instructeurs.

- **Suites de la refonte de l'accueil** (§7tervicies) : contraste du bouton de `AppWaitlistForm` (texte bleu nuit sur doré), liens principaux visibles sur ordinateur dans `SiteHeader` (touche tout le site), page « mentions légales », suppression du code mort `MarketingStyles.tsx` et `public/marketing/css|js`, police Geist étendue aux autres pages.

### 9.3 Gestion (côté admin)

- **Maintenance** (§7quinvicies) : Node 26 fait (§7tertricies, maintenu jusqu'en avril 2029 ; prévoir Node 28 ou la LTS suivante avant cette date) ; mettre Prisma à jour quand une version corrige `effect`.
- **Suites de l'audit de l'administration** (§7quatervicies, « Points restants ») : lot 1 fait (§7septvicies). Lot 2, connexions : compteurs préfixés et limite par identifiant, refus si la base est en panne, scrypt pour un identifiant inconnu, déconnexion côté serveur, essais sur le mot de passe actuel (`/api/account`), course sur le dernier SUPER_ADMIN. Lot 3, saisies : contrôle `Origin`, liens des annonces d'anglais, bornes de longueur des champs admin.

- **Anglais technique** (§7novodecies, §7duovicies) : étape 4 de la progression (chapitres 2+ servis par une page qui vérifie la progression), test de positionnement ; servir les chapitres payants aux abonnés actifs (R2 privé, URL signée, filigrane), brancher un agrégateur de paiement (CinetPay, Kkiapay…) pour activer les abonnements sans validation manuelle, fixer les prix après le test du groupe pilote. Application mobile (février 2027, §7duovicies) : prévenir la liste d'attente à la sortie (renseigner `notifiedAt`), servir les mêmes chapitres (fait : paquets sur R2, §7novovicies) et la même progression que le site (à faire).

- **Tableau de bord analytique** : au-delà du trafic (Vercel Analytics), un tableau montrant les matières les plus demandées, le taux de conversion demande → mise en relation réussie, et le temps moyen de traitement d'une candidature — pour piloter l'activité plutôt que seulement l'observer.
- **Historique des candidatures rejetées/suspendues avec motif.** Utile si un instructeur repostule des mois plus tard : retrouver pourquoi il avait été refusé la première fois, sans avoir à s'en souvenir.
- **Export PDF** en complément du CSV (§7duodecies), pour une fiche instructeur directement présentable/imprimable, si le besoin se confirme au-delà du tableur.
- **Bibliothèque** : favoris enregistrés dans le navigateur (sans compte), vignette/couverture optionnelle par ressource, et réduction du poids de `fond-etagere.jpg` (~4 Mo dans le dépôt ; déjà allégée à l'affichage par `next/image`).
</content>
</invoke>
