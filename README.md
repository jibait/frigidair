# Frigid'air

Appli web (téléphone d'abord) de gestion du stock alimentaire du foyer : scan des
produits par code-barres, date limite ajustée selon l'état du produit (ouvert, congelé,
décongelé), alertes avant péremption, recettes qui utilisent en priorité ce qui arrive en
date, et statistiques anti-gaspi.

## Démarche

Le projet est cadré avant d'écrire la moindre ligne de code :

| Étape | Document | Statut |
|---|---|---|
| 1 | [Cahier des charges fonctionnel](docs/01-cahier-des-charges.md) | v2.3 à valider (v2.2 validée) |
| 2 | [Charte graphique](https://claude.ai/artifact/PNkZj59h6Kp9qM5ErV6xTa) (page en ligne, privée) | v1, à relire |
| 3 | [Choix techniques](docs/03-choix-techniques.md) | v1.4 à valider (v1.3 validée) |
| 4 | [Bonnes pratiques de développement](docs/04-bonnes-pratiques.md) | v1.4 à valider (v1.3 validée) |
| 5 | Initialisation du projet (outils, dépôt, squelette Nuxt, vérifications) | En cours |
| 6 | [Modèle de données](docs/05-modele-de-donnees.md) | v1, à valider |

## Démarrer

Prérequis : Node.js 26 et pnpm 12 (version fixée par le champ `packageManager` de
`package.json`).

```powershell
pnpm install
```

```powershell
pnpm dev
```

L'appli est alors servie sur <http://localhost:3000>.

`pnpm install` active aussi un crochet Git qui **refuse tout commit contenant une clé ou
un mot de passe** (le dépôt est public).

| Commande | Rôle |
|---|---|
| `pnpm dev` | Serveur de développement, rechargé à chaque modification |
| **`pnpm verify`** | **Toutes les vérifications, à lancer avant chaque PR** : lint, types, tests, secrets, vulnérabilités, construction |
| `pnpm lint` / `pnpm lint:fix` | Règles de code et de mise en forme (ESLint), dont les frontières entre couches |
| `pnpm typecheck` | Vérification des types : interface, serveur, domaine et tests |
| `pnpm test` / `pnpm test:watch` | Tests unitaires (Vitest) |
| `pnpm test:coverage` | Tests unitaires avec couverture ; 100 % exigés sur `shared/domain` |
| `pnpm tokens` | Régénère `app/assets/css/tokens.css` depuis les tokens de la charte (`design/tokens.json`) |
| `pnpm secrets` | Recherche de clés et mots de passe (secretlint) |
| `pnpm audit:prod` | Failles graves ou critiques connues dans les dépendances |
| `pnpm build` / `pnpm preview` | Construction de production, puis aperçu en local |

Les vérifications tournent sur le poste : il n'y a pas d'intégration continue (voir
[bonnes pratiques §6](docs/04-bonnes-pratiques.md)). Les tests d'intégration (PGlite) et
de bout en bout (Playwright) arriveront avec les PR qui en ont besoin.

## Organisation du code

| Dossier | Contenu |
|---|---|
| `app/` | Interface Vue : pages, composants, sans logique métier ; styles dans `app/assets/css/` |
| `i18n/locales/` | Textes de l'interface (`fr.json`) |
| `design/` | Tokens de la charte graphique, copiés tels quels depuis la charte |
| `shared/domain/` | Règles métier pures (date effective, urgence…), testées à 100 % |
| `server/` | API, services, accès à la base, clients des services extérieurs (à venir) |
| `tests/` | `unit/`, puis `integration/` et `e2e/` |
| `scripts/`, `.githooks/` | Outillage : installation, génération des tokens, crochet Git de recherche de secrets |
| `docs/` | Cahier des charges, choix techniques, bonnes pratiques |

Détail et règles : [bonnes pratiques §2](docs/04-bonnes-pratiques.md).
