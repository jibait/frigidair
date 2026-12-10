# Choix techniques : Frigid'air

| | |
|---|---|
| Version | v1.4 |
| Date | 10 décembre 2026 |
| Statut | v1.4 à valider (v1.3 validée) |

Ce document dit **avec quoi** l'appli décrite dans le
[cahier des charges](01-cahier-des-charges.md) sera construite. Il respecte ses
contraintes : 0 € de fonctionnement, données hébergées dans l'Union européenne, appli
installable sur téléphone (HTTPS), et deux exigences ajoutées lors du choix des technos :
**aucune dépendance à Google** et **aucune mise en pause du service après quelques jours
sans utilisation**.

---

## 1. Décisions prises ensemble

| Sujet | Choix | Pourquoi |
|---|---|---|
| Framework | **Nuxt 4** (Vue 3) | Choix du propriétaire du projet : syntaxe lisible, écrans et partie serveur dans un même projet. |
| Hébergement | **Vercel**, offre Hobby, fonctions serveur à **Francfort** (`fra1`) | Gratuit pour un usage personnel, HTTPS d'office, déploiement automatique, Nuxt pris en charge sans configuration. Francfort pour être à côté de la base. |
| Base de données | **Neon** (PostgreSQL), région Francfort | Pas de Google. **Pas de mise en pause** : la base s'endort après 5 minutes d'inactivité et se réveille seule en une fraction de seconde à la requête suivante. Base relationnelle adaptée aux lots, mouvements et statistiques. |
| Comptes | **Better Auth**, **e-mail + mot de passe** | Bibliothèque libre, intégrée à l'appli (aucun fournisseur de comptes externe). Vérification de l'adresse e-mail et mot de passe oublié inclus. |
| Traduction | **DeepL API Free** | Meilleure qualité en français, 500 000 caractères gratuits par mois. Entreprise allemande. |
| Recettes | **Spoonacular** | Décidé avec le cahier des charges. |
| Fiches produits | **Open Food Facts** | Décidé avec le cahier des charges. |

## 2. Autres briques, proposées pour validation

| Besoin | Proposition | Pourquoi, et ce qui a été écarté |
|---|---|---|
| Langage | **TypeScript** en mode strict | Les erreurs de types sont détectées avant l'exécution ; indispensable pour un projet qui doit durer. |
| Accès à la base | **Drizzle ORM** + pilote serverless de Neon ; migrations versionnées avec `drizzle-kit` | Requêtes typées et proches du SQL, schéma de base décrit dans le code. Prisma écarté : plus lourd en environnement serverless. |
| Composants d'interface | **Nuxt UI** (libre, accessible, basé sur Tailwind CSS), thème calé sur les tokens de la charte | Fournit les feuilles d'action, notifications « Annuler », champs, fenêtres, déjà accessibles au clavier et aux lecteurs d'écran. Composants faits main écartés : plus long, accessibilité à refaire. |
| Icônes | **Lucide** via le module `@nuxt/icon` | Famille choisie dans la charte. |
| Police | **Nunito auto-hébergée** via le module `@nuxt/fonts` | La police est servie par l'appli, sans appel aux serveurs de Google (exigence RGPD et « pas de Google »). |
| Appli installable (PWA) | Module **`@vite-pwa/nuxt`** | Manifeste, icône d'écran d'accueil, service worker, mises à jour. |
| Lecture des codes-barres | **`barcode-detector`** (lecteur intégré du navigateur, sinon moteur ZXing en WebAssembly) | Gratuit et local : rien n'est envoyé à un service extérieur. Rapide sur Android, fonctionne sur iPhone. |
| Notifications push | **Web Push** standard (clés VAPID), bibliothèque `web-push` côté serveur | Standard du web, sans service tiers à abonnement (OneSignal, Firebase écartés). Voir le risque T2. |
| Déclencheur horaire des notifications | **cron-job.org** (service allemand gratuit) appelle **toutes les heures** une route de l'appli protégée par un secret, transmis dans un en-tête | Chaque utilisateur choisit son heure de notification (F7.6) : il faut un passage par heure. Les tâches planifiées de Vercel Hobby sont limitées à une par jour. GitHub Actions écarté : inutilisable sur le compte (T6). La route doit répondre en moins de 30 secondes. |
| E-mails (vérification, mot de passe oublié) | **Brevo**, offre gratuite (300 e-mails/jour) | Entreprise française, données en Europe. Voir le risque T3. |
| Validation des données | **Zod** | Vérifie chaque saisie et chaque réponse d'API extérieure avant de l'utiliser. |
| Dates | **date-fns** (format français), fuseau **Europe/Paris** ; dates de péremption stockées sans heure | « Aujourd'hui » et « J-1 » calculés à l'heure de Paris, sans décalage de fuseau. |
| Photos des fiches créées à la main | **Vercel Blob**, photos réduites dans le navigateur avant envoi | Stockage intégré à l'hébergeur. Quota gratuit à confirmer à la mise en place. |
| Code source | **GitHub**, dépôt **public**, utilisé seulement pour héberger le code, les PR et Dependabot ; **GitHub Actions désactivé** (T6) ; déploiement automatique sur Vercel | Alternatives étudiées et écartées : Codeberg (ses conditions d'utilisation excluent depuis juillet 2026 les projets écrits majoritairement par une IA), GitLab.com (hébergé chez Google Cloud), Bitbucket (50 minutes de CI par mois), forge auto-hébergée (machine et maintenance). Rester sur GitHub reste réversible : l'historique Git se déménage en une commande. |
| Vérifications | **En local uniquement** : une commande, `pnpm verify` (lint, types, tests, secrets, audit, construction), lancée avant chaque PR ; Vercel se contente de construire et de déployer | Choix du propriétaire. Remplace la pipeline GitHub Actions. Détaillé dans les bonnes pratiques §6. |
| Tests d'intégration | **PGlite** (PostgreSQL compilé en WebAssembly, exécuté dans le processus de test) avec Drizzle | Une vraie base PostgreSQL sans Docker ni serveur à lancer : les tests tournent sur le poste avec une simple commande. |
| Détection de secrets | **secretlint**, lancé avant chaque commit (crochet Git) et dans `pnpm verify` | Dépôt public : une clé doit être arrêtée **avant** le commit, pas après. Remplace gitleaks, qui tournait dans GitHub Actions. |

## 3. Architecture

```
Téléphone : appli Nuxt installée (PWA)
 ├─ caméra → lecture du code-barres dans le navigateur (barcode-detector)
 └─ HTTPS ─► Vercel, Francfort : Nuxt, routes serveur server/api/*
              ├─ Better Auth   → comptes, sessions
              ├─ Drizzle       → Neon PostgreSQL, Francfort
              ├─ Open Food Facts   (fiches produits)
              ├─ Spoonacular       (recettes)
              ├─ DeepL             (traduction des recettes à chaque consultation)
              ├─ Brevo             (e-mails de compte)
              └─ web-push  → service push du navigateur → notification sur le téléphone

cron-job.org, toutes les heures ─► /api/cron/notifications (secret partagé)
```

Les clés de Spoonacular, DeepL, Brevo et les clés VAPID ne quittent jamais le serveur.

## 4. Modèle de données (aperçu)

Détail, règles et décisions : [modèle de données](05-modele-de-donnees.md).

| Table | Contenu |
|---|---|
| `user`, `session`, `account`, `verification`, `rate_limit` | Comptes, gérés par Better Auth |
| `households`, `household_members` | Foyers et leurs réglages (nombre de personnes, régimes et allergies, seuils d'alerte, heure de notification) ; appartenance des comptes |
| `locations` | Emplacements du foyer et leur type (réfrigéré, congélateur, ambiant) |
| `categories`, `products` | Catégories et leurs durées de conservation par défaut ; **catalogue commun** à tous les comptes |
| `shelf_life_rules`, `household_products` | Durées modifiées par un foyer ; emplacement et type de date utilisés la dernière fois pour un produit |
| `lots` | Stock : produit, quantité, date et type de date, état, emplacement, date effective |
| `movements` | Retraits (date, quantité, motif) : base des statistiques |
| `last_actions` | Dernière action de chaque foyer, pour « Annuler » (F11) |
| `push_subscriptions` | Abonnements aux notifications, par appareil |
| `recipes`, `household_recipes` | Identifiant, titre et photo des recettes vues, seules données que Spoonacular permet de garder |

La règle de calcul de la date effective (cahier des charges, F6) est écrite comme une
fonction indépendante, couverte par des tests automatiques.

## 5. Sécurité et isolation des foyers

- Neon n'impose pas de règle d'isolation comme le faisait Supabase : c'est **le serveur
  de l'appli** qui l'applique. Chaque route récupère la session, en déduit le foyer, et
  passe par une couche d'accès aux données qui exige l'identifiant du foyer pour toute
  lecture ou écriture du stock.
- Un test automatique vérifie le critère d'acceptation : « un second compte ne voit rien
  du stock du premier ».
- Mots de passe hachés (scrypt, par défaut dans Better Auth) ; tentatives de connexion
  limitées.
- Secrets dans les variables d'environnement de Vercel (et, pour le secret du
  déclencheur, dans cron-job.org), jamais dans le code ; secretlint bloque un commit qui
  en contiendrait un.
- En-têtes de sécurité HTTP (dont la politique de contenu) via le module `nuxt-security`.

## 6. Quotas et coûts

Offres gratuites, vérifiées le 3 décembre 2026 (sources en fin de document).

| Service | Offre gratuite | Suffisant ? |
|---|---|---|
| Vercel Hobby | Usage personnel non commercial ; une région de fonctions au choix ; tâches planifiées une fois par jour | Oui |
| Neon Free | 1 Go par projet ; 100 heures de calcul par mois ; veille après 5 min, réveil automatique | Oui : stock et catalogue d'un foyer pèsent quelques mégaoctets |
| Spoonacular Free | **50 ou 150 points par jour** selon les sources ; une recherche coûte environ 1 à 1,5 point, un détail de recette 1 point | Oui pour un usage personnel, même à 50 points. Ses conditions interdisent de garder le contenu des recettes : chaque consultation coûte son point. Quota exact à confirmer à l'inscription |
| DeepL API Free | 500 000 caractères par mois ; au-delà, la traduction s'arrête sans facturation | Oui : environ 150 à 200 consultations de recettes par mois, chacune traduite à nouveau |
| Brevo Free | 300 e-mails par jour | Oui |
| GitHub Free | Dépôt public, PR, Dependabot ; Actions non utilisé (T6) | Oui |
| cron-job.org | Gratuit ; intervalle minimal d'une minute ; réponse attendue en moins de 30 secondes environ | Oui : un appel par heure, plus un par semaine pour la sauvegarde |
| Open Food Facts | Gratuit, sans clé ; l'appli doit s'identifier (nom et contact) | Oui |

**Total : 0 € par mois**, sans nom de domaine pour l'instant (voir T3).

## 7. Environnement de développement

- **Node.js** 26, même version majeure en local et sur Vercel.
- **pnpm** 12 comme gestionnaire de paquets.
- **VS Code** avec l'extension officielle Vue.
- **Git** et un compte GitHub. Pas besoin de Docker : les tests utilisent PGlite.

Le détail (conventions, tests, revue, déploiement) fait l'objet de l'étape 4.

## 8. Risques et points ouverts

| # | Sujet | Proposition |
|---|---|---|
| T1 | Le quota gratuit de Spoonacular est annoncé à 50 ou 150 points par jour selon les sources, et ses conditions interdisent de garder le contenu des recettes (modèle de données §4.7). | Vérifier le quota sur le tableau de bord à l'inscription ; 50 points suffisent pour un usage personnel. Un accord écrit de Spoonacular permettrait de garder une heure les recettes consultées. |
| T2 | **Les notifications push passent par le service du navigateur** : celui de Google sur Android (Chrome), celui d'Apple sur iPhone. Aucun moyen de l'éviter pour une appli web. Le contenu est chiffré de bout en bout : ces services ne peuvent pas le lire. | **Tranché : exception acceptée.** Seule entorse à la règle « pas de Google ». |
| T3 | Sans nom de domaine, l'appli a une adresse en `.vercel.app` et les e-mails de Brevo risquent d'arriver en indésirables. Le nom « Frigid'air » doit aussi être vérifié (proche de la marque Frigidaire). | **Tranché : pas de domaine pour l'instant.** Adresse en `.vercel.app` ; à la première réception, marquer l'expéditeur des e-mails comme « non indésirable ». Si Brevo refuse d'envoyer sans domaine vérifié, on en reparle à la mise en place. À rouvrir avant toute ouverture au public. |
| T4 | Vercel Hobby est réservé à un usage non commercial. | Si l'appli devient publique et payante : plan Pro de Vercel ou autre hébergeur. |
| T5 | Vercel, Neon et GitHub sont des sociétés américaines ; les données sont hébergées dans l'UE (Francfort). | Acceptable pour un usage personnel ; à réexaminer avant une ouverture au public. |
| T6 | **Le compte GitHub est verrouillé côté facturation** : aucune tâche GitHub Actions ne démarre, même sur un dépôt public, alors qu'aucun paiement n'est dû. Seul le support de GitHub peut lever ce verrou. | **Tranché : se passer de GitHub Actions.** Vérifications et tests en local avant chaque PR, déclencheurs par cron-job.org, secretlint avant chaque commit. Pas d'intégration continue, même si le compte est débloqué : la pipeline GitHub Actions a été supprimée (choix du propriétaire). |

## 9. Sources

- Vercel : [offre Hobby](https://vercel.com/docs/plans/hobby),
  [tâches planifiées](https://vercel.com/docs/cron-jobs/usage-and-pricing),
  [région des fonctions](https://vercel.com/docs/functions/configuring-functions/region)
- Neon : [limites de l'offre gratuite](https://neon.com/faqs/free-plan-limits-and-quotas),
  [tarifs](https://neon.com/pricing)
- Supabase (écarté) : [tarifs et mise en pause](https://supabase.com/pricing)
- Spoonacular : [plans relevés par apis.io](https://apis.io/plans/spoonacular/spoonacular-plans-pricing/)
  (source non officielle), [conditions d'utilisation](https://spoonacular.com/food-api/terms)
- DeepL : [limites d'usage](https://developers.deepl.com/docs/resources/usage-limits)
- Brevo : [SMTP gratuit](https://www.brevo.com/free-smtp-server/)
- Better Auth : [adaptateur Drizzle](https://better-auth.com/docs/adapters/drizzle),
  [exemple Nuxt](https://better-auth.com/docs/examples/nuxt.md)
- Nuxt : [journal des versions](https://nuxt.com/changelog)
- GitHub : [compte verrouillé](https://docs.github.com/en/billing/how-tos/troubleshooting/locked-account),
  [Dependabot sans Actions](https://docs.github.com/enterprise-cloud@latest/code-security/dependabot/working-with-dependabot/about-dependabot-on-github-actions-runners)
- Vercel : [fournisseurs Git pris en charge](https://vercel.com/docs/git)
- cron-job.org : [FAQ](https://cron-job.org/faq/)
- Codeberg (écarté) : [interdiction des projets générés par IA](https://itsfoss.com/news/codeberg-bans-ai-contributions/),
  [FAQ](https://docs.codeberg.org/getting-started/faq/)

## 10. Historique

| Version | Date | Changements |
|---|---|---|
| v1 | 3 décembre 2026 | Première rédaction, après le choix de Nuxt, de l'e-mail + mot de passe, de DeepL, et des exigences « pas de Google, pas de mise en pause ». |
| v1.1 | 3 décembre 2026 | Validé. Notifications push acceptées malgré le passage par le service de Google sur Android (T2) ; pas de nom de domaine pour l'instant (T3). |
| v1.2 | 3 décembre 2026 | Validé. Compte GitHub verrouillé (T6) : dépôt passé en public, GitHub Actions remplacé par des vérifications en local (choix du propriétaire), cron-job.org comme déclencheur, PGlite pour les tests d'intégration, secretlint pour les secrets. Alternatives à GitHub étudiées et écartées. |
| v1.3 | 10 décembre 2026 | Pipeline GitHub Actions supprimée : pas d'intégration continue, même si le compte est débloqué (T6, choix du propriétaire). |
| v1.4 | 10 décembre 2026 | À valider, avec le [modèle de données](05-modele-de-donnees.md) : aperçu du §4 mis à jour. Plus de cache de recettes ni de traductions, interdit par les conditions de Spoonacular (§6, T1). |
