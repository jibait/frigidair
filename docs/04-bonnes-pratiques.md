# Bonnes pratiques de développement : Frigid'air

| | |
|---|---|
| Version | v1.5 |
| Date | 10 décembre 2026 |
| Statut | Validé |

Ce document fixe **comment** l'appli est développée, testée et livrée. Il s'appuie sur le
[cahier des charges](01-cahier-des-charges.md) et les [choix techniques](03-choix-techniques.md).

---

## 1. Rôles

- **Claude** écrit le code, les tests et la documentation. Chaque sujet fait l'objet
  d'une branche et d'une demande de fusion (pull request, « PR ») vers la branche de
  développement `dev`, que Claude fusionne dès que les vérifications passent (§5).
- **Le propriétaire du projet** teste les nouveautés sur l'adresse d'aperçu de `dev` et
  décide de la mise en production, en fusionnant `dev` dans `main` (§5). Il ne relit pas le code au quotidien,
  mais doit pouvoir s'y plonger si quelque chose tourne mal : **le code est écrit pour
  être compris par un développeur expérimenté qui ne l'a pas écrit**.
- **Les vérifications automatiques** (§6) sont le premier garde-fou : une PR dont une
  vérification échoue ne peut pas être fusionnée.

## 2. Architecture du code et séparation des responsabilités

```
app/                      Interface (Vue)
  pages/                  Un fichier = un écran. Assemble des composants, ne calcule rien.
  components/             Affichage. Aucun appel réseau direct.
  composables/            État de l'interface et appels à l'API de l'appli (useLots, useScanner…).
shared/
  domain/                 Règles métier pures, sans dépendance : date effective, fusion et
                          scission de lots, niveaux d'urgence, statistiques.
  schemas/                Schémas Zod et types partagés entre interface et serveur.
server/
  api/                    Routes HTTP : session, validation des entrées, appel d'un service,
                          réponse. Rien d'autre.
  services/               Cas d'usage (addLot, withdrawLot, cookRecipe…) : orchestrent le
                          domaine, les dépôts et les intégrations.
  repositories/           SEUL endroit qui lit ou écrit en base (Drizzle).
  integrations/           Un client par service extérieur (Open Food Facts, Spoonacular,
                          DeepL, Brevo, Web Push), chacun derrière une interface.
  db/                     Schéma de la base et migrations.
tests/
  unit/  integration/  e2e/
```

Règles :

1. **Dépendances à sens unique** : `api` → `services` → `domain`, `repositories`,
   `integrations`. Le domaine ne dépend de rien ; aucun module n'importe une couche
   au-dessus de la sienne.
2. **Pas de logique métier** dans les composants Vue ni dans les routes HTTP : elle vit
   dans `shared/domain` (règles pures) ou `server/services` (cas d'usage).
3. **Isolation des foyers** : toute fonction de `repositories` qui touche aux données d'un
   foyer prend `householdId` en paramètre obligatoire. Cet identifiant vient toujours de la
   session côté serveur, jamais d'un paramètre envoyé par le navigateur.
4. **Services extérieurs remplaçables** : chaque intégration expose une interface ; les
   tests utilisent une fausse implémentation, sans appel réseau.
5. **Erreurs** : erreurs métier typées (`NotFoundError`, `QuotaExceededError`…), converties
   en réponses HTTP à un seul endroit. Les messages affichés suivent le ton de la charte.
6. **Configuration** : variables d'environnement lues via la configuration de Nuxt et
   validées au démarrage ; l'appli refuse de démarrer s'il en manque une.
7. **Taille** : une fonction fait une chose ; un fichier qui dépasse 300 lignes est à
   découper.

## 3. Conventions de code

- **TypeScript strict**, pas de `any` (sauf exception justifiée en commentaire).
- **Anglais** pour le code, les noms de tables et de colonnes, et les messages de commit.
  Base de données en `snake_case`, TypeScript en `camelCase`, composants en `PascalCase`.
- **Français** pour tous les textes de l'interface, centralisés dans un fichier de
  traduction (`i18n/locales/fr.json`), même s'il n'y a qu'une langue.
- **Style** : ESLint avec la configuration officielle de Nuxt, règles de mise en forme
  incluses ; appliqué automatiquement, sans débat de style.
- **Interface** : uniquement les tokens de la charte graphique (variables CSS), jamais de
  couleur ni de taille en dur ; composants Nuxt UI thémés.

### Glossaire français → anglais

| Cahier des charges | Code |
|---|---|
| Foyer | `household` |
| Lot | `lot` |
| Emplacement (réfrigéré, congélateur, ambiant) | `location` (`fridge`, `freezer`, `pantry`) |
| Catalogue commun, fiche produit | `products`, `product` |
| Date imprimée | `printedDate` |
| Type de date : DLC, DDM, estimée | `dateKind` : `use_by`, `best_before`, `estimated` |
| État : fermé, ouvert, congelé, décongelé | `state` : `sealed`, `opened`, `frozen`, `thawed` |
| Date effective | `effectiveDate` |
| Niveau d'urgence : rouge, orange, vert, à vérifier | `urgency` : `urgent`, `soon`, `fresh`, `check` |
| Retrait, motif : consommé, jeté, autre | `withdrawal`, `reason` : `consumed`, `discarded`, `other` |
| Mouvement | `movement` |
| Durées de conservation | `shelfLifeRules` |

## 4. Commentaires et documentation

**Un commentaire explique pourquoi, pas ce que fait le code.**

Obligatoire :

- un bloc de documentation (JSDoc) sur chaque fonction exportée de `shared/domain`,
  `server/services` et `server/integrations` : rôle, paramètres, valeur rendue, erreurs
  possibles ;
- la **référence à l'exigence** du cahier des charges qu'implémente une règle métier
  (`@see CDC F6`, `@see CDC F12.3`), pour retrouver le pourquoi en un clic ;
- un commentaire sur tout choix non évident, contournement (avec lien vers la source du
  problème) ou limite connue (quota, comportement d'un navigateur).

Interdit : commentaires qui paraphrasent le code, code mort laissé en commentaire,
`TODO` sans explication ni suite prévue.

Documentation tenue à jour :

- `README.md` : présentation, installation, commandes, variables d'environnement ;
- `docs/adr/` : une fiche par décision d'architecture (contexte, décision, conséquences),
  par exemple « 0001 : Neon plutôt que Supabase » ;
- la description de chaque PR (§5).

## 5. Git et flux de livraison

- **Deux branches permanentes** :
  - **`main`**, la production, mise en ligne automatiquement par Vercel. Elle ne reçoit
    que la PR `dev` → `main`, fusionnée par le propriétaire. Une règle GitHub
    (« ruleset » `main: production`) l'impose : PR obligatoire, fusion par commit de
    fusion uniquement, ni suppression de la branche ni réécriture de son historique.
  - **`dev`**, la branche de développement, où arrive tout le travail. Son aperçu Vercel
    a une adresse fixe : c'est là que le propriétaire teste. Une règle GitHub
    (`dev: development`) interdit de la supprimer ou de réécrire son historique.
- **Une branche courte par sujet**, partie de `dev` : `feat/barcode-scan`,
  `fix/thawed-expiry`, `docs/…`, `chore/…`. Aucun envoi direct sur `dev` ni sur `main`.
- **Commits** au format Conventional Commits, en anglais, petits et cohérents :
  `feat(stock): split lot when opening part of it`.
- **PR courte vers `dev`** (idéalement moins de 400 lignes modifiées). Description **en français**,
  écrite pour le propriétaire :
  - ce qui change pour l'utilisateur et les exigences couvertes (F4.5…) ;
  - **comment tester sur l'aperçu**, étape par étape ;
  - captures d'écran, risques, points d'attention.
- **Relecture** : Claude relit sa propre PR (revue de code automatisée) avant de la
  fusionner.
- **Fusion dans `dev`** : par Claude, en « squash » (un commit par sujet), dès que
  `pnpm verify` passe. La branche du sujet est ensuite supprimée.
- **Mise en production** : Claude tient à jour une PR `dev` → `main` qui liste les sujets
  en attente et comment les tester. Le propriétaire les teste sur l'aperçu de `dev`, puis
  fusionne cette PR :
  - par un **commit de fusion** (« Create a merge commit »), jamais en « squash » : sinon
    `dev` et `main` n'auraient plus la même histoire, et la PR suivante serait en
    conflit ;
  - sans supprimer la branche `dev` ensuite.
- **Versions** : un tag à chaque étape marquante (`v0.1.0` pour le stock, etc.), avec des
  notes de version en français.

## 6. Vérifications

Les vérifications tournent **sur le poste** : pas d'intégration continue, par choix du
propriétaire (GitHub Actions est de toute façon inutilisable sur le compte, voir choix
techniques T6). Vercel se contente de construire et de
déployer. Toutes les étapes sont bloquantes, sauf mention contraire.

**Avant chaque commit**, automatiquement (crochet Git installé par `pnpm install`) :

| Étape | Outil | Rôle |
|---|---|---|
| Secrets | secretlint | Aucune clé ni mot de passe ne part dans un commit, donc jamais sur le dépôt public |

**Avant d'ouvrir ou de mettre à jour une PR**, la commande `pnpm verify` :

| # | Étape | Outil | Rôle |
|---|---|---|---|
| 1 | Lint | ESLint | Style, erreurs courantes, frontières entre couches |
| 2 | Types | `nuxt typecheck` | Erreurs de types dans tout le projet, tests compris |
| 3 | Tests unitaires et d'intégration | Vitest + couverture ; PGlite pour la base | Règles métier, services, isolation des foyers ; seuils de couverture (§7) |
| 4 | Secrets | secretlint | Second filet, si le crochet a été contourné |
| 5 | Vulnérabilités | `pnpm audit` | Bloquant pour les failles graves et critiques seulement |
| 6 | Construction | `nuxt build` | L'appli se construit |

Puis, quand la PR touche à l'interface, les **tests de bout en bout et de régression**
(Playwright, écran de téléphone, contrôle d'accessibilité avec axe).

Le résultat de ces vérifications est indiqué dans la description de la PR. Le
propriétaire peut les relancer lui-même avec les mêmes commandes.

Aucun appel réel aux services extérieurs dans les tests : ils sont remplacés par des
réponses enregistrées.

## 7. Stratégie de tests

| Niveau | Quoi | Objectif |
|---|---|---|
| **Unitaire** (Vitest) | `shared/domain` : chaque ligne du tableau de la date effective (F6) et ses cas limites (DLC dépassée, recongélation, DDM, changement d'heure), fusion et scission de lots (F4), niveaux d'urgence et seuils (F7), choix du lot le plus proche de sa date (F12.3), statistiques (F9) | 100 % des branches du domaine |
| **Intégration** (Vitest + PGlite, un vrai PostgreSQL en mémoire) | Dépôts et services : isolation des foyers, retrait et mouvements, « Annuler » (F11), « J'ai cuisiné » (F10), recettes vues par le foyer (F8.7) | 80 % des lignes des services |
| **Composants** (Vitest + `@nuxt/test-utils`) | Seulement les composants qui portent de la logique : formulaires, badge d'urgence | Au cas par cas |
| **Bout en bout / régression** (Playwright) | **Un scénario par critère d'acceptation** du cahier des charges (§9), sur un écran de téléphone | Tous les critères couverts |

Règles :

- **Non-régression** : toute correction de bug commence par un test qui reproduit le bug
  (il échoue), puis la correction (il passe). Ce test reste dans la suite.
- **Tests déterministes** : la date du jour est injectée (horloge simulée), aucun appel
  réseau réel, données de test créées par des fonctions dédiées, jamais de données
  personnelles réelles.
- La caméra est contournée dans les tests de bout en bout par la saisie manuelle du code
  (F2.9).

## 8. Base de données et environnements

| Environnement | Base | Déploiement |
|---|---|---|
| Local | PostgreSQL dans Docker, ou PGlite (choix fait dans la PR de la base de données) | `pnpm dev` |
| Tests | PGlite, base en mémoire recréée à chaque test, migrations appliquées | Sur le poste (`pnpm verify`) |
| Aperçu de `dev` | Branche Neon `dev`, gardée d'une version à l'autre | Vercel, automatique à chaque fusion dans `dev` ; adresse fixe, celle où teste le propriétaire |
| Aperçu d'une PR | Branche Neon dédiée à la PR, si possible (intégration Neon de Vercel, à confirmer à la mise en place) | Vercel, automatique pour chaque PR, pour tester un sujet seul |
| Production | Branche principale de Neon | Vercel, automatique à la fusion dans `main` |

- Le schéma est décrit dans `server/db/schema.ts` ; les **migrations** sont générées par
  `drizzle-kit`, versionnées et relues dans la PR. Aucune modification manuelle de la
  base de production.
- Migrations **rétrocompatibles** : on ajoute avant de supprimer, pour qu'une version
  déployée ne casse jamais avec le schéma suivant.
- Migrations appliquées automatiquement avant chaque mise en production.
- **Sauvegarde** (exigence du cahier des charges) : export complet hebdomadaire de la
  base, chiffré, conservé 90 jours, en plus de l'historique de Neon. Déclenché par
  cron-job.org sur une route protégée par un secret ; lieu de stockage (Vercel Blob a
  priori) arrêté dans la PR de la base de données.

## 9. Secrets et configuration

- `.env` jamais commité ; un `.env.example` documente chaque variable.
- Secrets de production et d'aperçu dans Vercel ; secret des déclencheurs (notifications,
  sauvegarde) dans Vercel et dans cron-job.org.
- Le dépôt est **public** : secretlint bloque tout commit contenant une clé (§6).
- Clés différentes en développement et en production.
- Une clé exposée par erreur est révoquée et remplacée immédiatement.
- Les comptes et clés des services sont créés et saisis par le propriétaire, jamais par
  Claude.

## 10. Dépendances

- Fichier de verrouillage commité, versions exactes.
- **Mises à jour** proposées chaque semaine par Dependabot, regroupées, vers `dev`. Comme
  toute PR, elles ne sont fusionnées qu'après `pnpm verify` sur le poste. Une mise à jour
  majeure peut changer l'appli : la PR `dev` → `main` la signale, pour que le propriétaire
  la teste. Avec GitHub Actions
  désactivé sur le dépôt, Dependabot passe par sa propre application GitHub.
- **Délai de prudence** : une nouvelle version d'une dépendance n'est adoptée qu'une
  semaine après sa publication (réglage `minimumReleaseAge` de pnpm), pour se protéger
  des paquets piégés.
- **Scripts d'installation bloqués** : une dépendance ne peut exécuter de script à
  l'installation que si elle est autorisée dans `pnpm-workspace.yaml` (`allowBuilds`),
  avec la raison en commentaire.
- **Exceptions à l'audit** : une faille grave qui ne peut pas être corrigée tout de suite
  et ne touche pas l'appli déployée (outil de construction, par exemple) peut être
  ignorée, avis par avis, dans `pnpm-workspace.yaml` (`auditConfig.ignoreGhsas`), avec le
  chemin de la dépendance, la raison et une date de réexamen. Jamais de niveau de
  gravité ignoré en bloc. Mieux vaut, quand c'est sûr, **forcer une version corrigée**
  de la dépendance indirecte (`overrides` dans `pnpm-workspace.yaml`), avec la raison,
  la vérification faite et la condition de retrait.
- Toute nouvelle dépendance est justifiée dans la PR : utilité, taille, maintenance,
  licence compatible, et respect des contraintes (pas de Google, gratuit).

## 11. Définition de « terminé »

Une PR n'est proposée que si :

- [ ] elle répond à une ou plusieurs exigences du cahier des charges, citées ;
- [ ] les tests correspondants sont écrits ; `pnpm verify` (et les tests de bout en bout
      si l'interface change) passent sur le poste, résultat indiqué dans la PR (§6) ;
- [ ] le code respecte l'architecture (§2) et les règles de commentaires (§4) ;
- [ ] les écrans utilisent les tokens et le ton de la charte, et sont accessibles
      (clavier, contrastes, libellés) sur un écran de téléphone ;
- [ ] les migrations éventuelles sont rétrocompatibles ;
- [ ] la documentation est à jour (README, fiche de décision si besoin) ;
- [ ] la description explique comment tester sur l'aperçu.

Elle est alors fusionnée dans `dev`. Elle arrive en production quand le propriétaire,
après l'avoir testée sur l'aperçu de `dev`, fusionne la PR `dev` → `main` (§5).

## 12. Historique

| Version | Date | Changements |
|---|---|---|
| v1 | 3 décembre 2026 | Première rédaction, d'après les choix du propriétaire : il teste et peut lire le code, branche + aperçu + pipeline de tests, code en anglais, tests ciblés. Validé le jour même. |
| v1.1 | 3 décembre 2026 | Initialisation du projet : scripts d'installation bloqués sauf autorisation, règle des exceptions à l'audit (§10). |
| v1.2 | 3 décembre 2026 | Validé. GitHub Actions inutilisable (choix techniques, T6) : vérifications en local uniquement, par `pnpm verify` et un crochet Git secretlint (§6) ; PGlite pour les tests d'intégration (§7, §8) ; sauvegarde déclenchée par cron-job.org (§8) ; protection de `main` activable (§5). |
| v1.3 | 10 décembre 2026 | Pipeline GitHub Actions supprimée, tests et vérifications en local uniquement (§6, choix du propriétaire) ; versions forcées de dépendances indirectes plutôt qu'exceptions à l'audit quand c'est sûr (§10). |
| v1.4 | 10 décembre 2026 | Validé avec le [modèle de données](05-modele-de-donnees.md) : plus de cache de recettes à tester (§7), interdit par les conditions de Spoonacular. Claude fusionne lui-même les PR de documentation et de maintenance, dès que `pnpm verify` passe (§1, §5, §10, §11 ; choix du propriétaire). |
| v1.5 | 10 décembre 2026 | Branche de développement `dev` (choix du propriétaire) : chaque sujet passe par une PR vers `dev`, fusionnée par Claude dès que `pnpm verify` passe ; le propriétaire teste sur l'aperçu de `dev` et met en production en fusionnant `dev` dans `main` (§1, §5, §8, §10, §11). Règles GitHub sur `main` et `dev` (§5). |
