# Modèle de données : Frigid'air

| | |
|---|---|
| Version | v1.1 |
| Date | 10 décembre 2026 |
| Statut | Validé |

Ce document décrit **ce que l'appli garde en base** pour toute la version 1 du
[cahier des charges](01-cahier-des-charges.md) (CDC), et les règles qui protègent ces
données. Il détaille l'aperçu des [choix techniques](03-choix-techniques.md) §4. Une fois
validé, il sert de référence au schéma écrit dans le code (`server/db/schema.ts`).

Les noms de tables et de colonnes sont en anglais, en `snake_case`, d'après le glossaire
des [bonnes pratiques](04-bonnes-pratiques.md) §3. Les décisions prises avec le propriétaire
sont regroupées au §6.

---

## 1. Principes

1. **Chaque donnée d'un foyer porte l'identifiant du foyer** (`household_id`,
   obligatoire). Le serveur le tire toujours de la session, jamais de la requête du
   navigateur (CDC F1.3). Là où deux données du même foyer se référencent (un lot et son
   emplacement), la base vérifie elle-même qu'elles appartiennent au même foyer.
2. **Le stock ne contient que ce qui est là.** Un lot disparaît quand sa quantité tombe
   à 0. Ce qui est sorti est raconté par les **mouvements**, qui se suffisent à
   eux-mêmes : ils alimentent les statistiques même quand le lot n'existe plus.
3. **La date effective est enregistrée sur le lot**, calculée par une règle du domaine
   (`shared/domain`) à chaque changement (CDC F6.4). La base peut alors trier, filtrer
   et choisir les lots à notifier sans refaire le calcul.
4. **Deux sortes de dates** :
   - les jours du calendrier (date imprimée, date d'ouverture, de congélation…) sont des
     dates sans heure (`date`), comptées à l'heure de Paris ;
   - les instants (création, envoi d'une notification…) sont des horodatages avec fuseau
     (`timestamptz`).
5. **Identifiants** : UUID générés par la base, comptes compris. Ils ne se devinent pas
   (une adresse d'écran ne révèle rien) et ne dépendent pas de l'ordre de création.
6. **Données minimales** (RGPD) : l'adresse e-mail est la seule donnée personnelle
   demandée. Les fiches du catalogue commun ne disent pas qui les a créées aux autres
   comptes.
7. **Listes de valeurs** (état, motif, type d'emplacement…) : types énumérés de
   PostgreSQL, que la base refuse de voir sortir de la liste.

## 2. Vue d'ensemble

```mermaid
erDiagram
  user ||--o| household_members : "appartient à"
  user ||--o{ session : ""
  user ||--o{ account : ""
  user ||--o{ push_subscriptions : "un par appareil"
  households ||--o{ household_members : ""
  households ||--o{ locations : ""
  households ||--o{ lots : ""
  households ||--o{ movements : ""
  households ||--o{ shelf_life_rules : ""
  households ||--o{ household_products : ""
  households ||--o{ recent_actions : "Annuler"
  households ||--o{ household_recipes : ""
  locations ||--o{ lots : ""
  categories ||--o{ products : ""
  categories ||--o{ shelf_life_rules : ""
  products ||--o{ lots : ""
  products ||--o{ movements : ""
  products ||--o{ household_products : ""
  recipes ||--o{ household_recipes : ""
```

En résumé :

| Partagé entre tous les comptes | Propre à chaque foyer |
|---|---|
| `categories`, `products` (catalogue commun), `recipes` | `households`, `locations`, `lots`, `movements`, `shelf_life_rules`, `household_products`, `recent_actions`, `household_recipes` |

## 3. Tables

Les colonnes `created_at` et `updated_at` (horodatages) existent partout où elles servent,
sans être répétées dans les tableaux.

### 3.1 Comptes

Tables gérées par **Better Auth** (choix techniques §1), sous leurs noms habituels :

| Table | Contenu |
|---|---|
| `user` | Compte : adresse e-mail, adresse vérifiée ou non. Better Auth exige aussi un nom : il reste vide, l'appli ne le demande pas. |
| `account` | Mot de passe haché (scrypt). |
| `session` | Sessions ouvertes, par appareil. |
| `verification` | Jetons de vérification d'adresse et de mot de passe oublié. |
| `rate_limit` | Compteurs de tentatives de connexion. Ils sont gardés en base parce que chaque appel au serveur peut tomber sur une instance différente chez Vercel. |

### 3.2 Foyer

**`households`** : le foyer **et ses réglages** (CDC F1.4, F7.2, F7.6).

| Colonne | Type | Règle |
|---|---|---|
| `id` | uuid | |
| `people_count` | entier | Nombre de personnes, de 1 à 20, 2 par défaut. Sert de nombre de parts pour les recettes (F8.2). |
| `diets` | liste de textes | Régimes (végétarien, sans gluten…), codes acceptés par Spoonacular. Vide par défaut. |
| `intolerances` | liste de textes | Allergies et intolérances, codes acceptés par Spoonacular. Vide par défaut. |
| `urgent_days` | entier | Seuil du niveau rouge, 1 par défaut. |
| `soon_days` | entier | Seuil du niveau orange, 3 par défaut. La base vérifie `0 ≤ urgent_days ≤ soon_days`. |
| `notify_hour` | entier | Heure de la notification, de 0 à 23, à l'heure de Paris ; 18 par défaut. |
| `last_notified_on` | date | Dernier jour où une notification est partie : au plus une par jour (F7.6). |

**`household_members`** : qui appartient à quel foyer.

| Colonne | Type | Règle |
|---|---|---|
| `household_id` | uuid | |
| `user_id` | uuid | **Unique** : en V1, un compte appartient à un seul foyer (CDC §2). |
| `role` | `owner` ou `member` | `owner` pour le créateur (F1.2) ; `member` servira aux invitations, prévues plus tard. |

### 3.3 Emplacements

**`locations`** (CDC F5).

| Colonne | Type | Règle |
|---|---|---|
| `id` | uuid | |
| `household_id` | uuid | |
| `name` | texte | 1 à 40 caractères ; deux emplacements d'un même foyer ne peuvent pas porter le même nom, majuscules mises à part. |
| `kind` | `fridge`, `freezer` ou `pantry` | Réfrigéré, congélateur ou ambiant. |

Un foyer naît avec Frigo, Congélateur et Placard (F5.1). Un emplacement qui contient
encore des lots ne peut pas être supprimé : la base le refuse (F5.2).

### 3.4 Catalogue et durées de conservation

**`categories`** : catégories de produits, **communes** à tous, avec leurs durées par
défaut (F6.1). Le code (`dairy`, `meat`, `leftover`…) est la clé. Le libellé affiché est
dans `i18n/locales/fr.json`, comme tous les textes de l'appli.

| Colonne | Type | Règle |
|---|---|---|
| `code` | texte | Clé. |
| `opened_days` | entier | Durée après ouverture. |
| `frozen_days` | entier | Durée au congélateur, pour un produit congelé maison. |
| `thawed_days` | entier | Durée après décongélation. |
| `estimated_days` | entier | Durée sans date imprimée, qui donne la date estimée (F3.3). |
| `commercial_frozen` | booléen | Pré-sélectionne « surgelé du commerce » lors d'un ajout direct au congélateur (F5.4). |

Une durée peut être vide quand elle n'a pas de sens pour la catégorie. Les valeurs
elles-mêmes restent à fixer (CDC Q3) : elles seront livrées avec le schéma.

**`products`** : le **catalogue commun** (CDC F2, F3).

| Colonne | Type | Règle |
|---|---|---|
| `id` | uuid | |
| `barcode` | texte | Code EAN-13 ou EAN-8 (8 ou 13 chiffres). **Unique**. Vide pour un produit sans code-barres (F3). |
| `name`, `brand` | texte | Nom (obligatoire) et marque. |
| `quantity_label` | texte | Contenance telle qu'affichée : « 1 L », « 4 × 125 g ». |
| `image_url` | texte | Photo : celle d'Open Food Facts, ou celle envoyée dans Vercel Blob pour une fiche créée à la main. |
| `category_code` | texte | Catégorie ; `other` si aucune ne convient. |
| `generic_name` | texte | Nom générique, « yaourt nature » (F2.5, F2.6). |
| `recipe_ingredient` | texte | Ingrédient pour les recettes, en français, corrigeable (F2.6). Vide si le produit ne sert pas en cuisine. |
| `recipe_ingredient_en` | texte | Le même, traduit en anglais par DeepL quand il est saisi : c'est ce que Spoonacular comprend. |
| `opened_days`, `frozen_days`, `thawed_days`, `estimated_days` | entier | Durées propres au produit, facultatives : elles l'emportent sur celles de la catégorie (F6.2). |
| `source` | `open_food_facts`, `manual` ou `seed` | Provenance : copie d'Open Food Facts (F2.3), fiche créée à la main (F2.4) ou fiche livrée avec l'appli (fruits, légumes, reste maison : F3.2). |
| `created_by` | uuid | Compte qui a créé la fiche, pour trancher plus tard qui peut la corriger (CDC Q1). Jamais montré aux autres comptes ; vidé si le compte est supprimé. |
| `search_text` | texte | Nom, marque et nom générique en minuscules et sans accents, pour la recherche par nom (F3.1). Tenu à jour par le serveur. |

Une fiche n'est jamais supprimée : des lots et des mouvements de tous les foyers peuvent
y renvoyer.

**`shelf_life_rules`** : les durées d'une catégorie **modifiées par un foyer** dans ses
réglages (F6.1). Une ligne par foyer et par catégorie modifiée. Une durée vide reprend
celle de la catégorie.

| Colonne | Type |
|---|---|
| `household_id`, `category_code` | uuid, texte (clé à deux colonnes) |
| `opened_days`, `frozen_days`, `thawed_days`, `estimated_days` | entier |

**`household_products`** : les habitudes d'un foyer pour un produit, pour pré-remplir
l'ajout suivant.

| Colonne | Type | Règle |
|---|---|---|
| `household_id`, `product_id` | uuid | Clé à deux colonnes. |
| `last_location_id` | uuid | Emplacement utilisé la dernière fois (F2.8). Vidé si l'emplacement est supprimé. |
| `last_date_kind` | `use_by`, `best_before` ou `estimated` | Type de date choisi la dernière fois : DLC ou DDM est ainsi proposé au scan suivant (parcours 1). |

### 3.5 Stock

**`lots`** (CDC F4, F6).

| Colonne | Type | Règle |
|---|---|---|
| `id` | uuid | |
| `household_id` | uuid | |
| `product_id` | uuid | Fiche du catalogue. |
| `label` | texte | Nom libre d'un reste maison : « lasagnes » (F3.4). Vide pour les autres lots. |
| `quantity` | entier | Nombre d'unités, **au moins 1** (F4.2). |
| `date_kind` | `use_by`, `best_before` ou `estimated` | DLC, DDM ou date estimée. |
| `printed_date` | date | La date imprimée, ou la date estimée quand `date_kind` vaut `estimated`. |
| `state` | `sealed`, `opened`, `frozen` ou `thawed` | Fermé, ouvert, congelé ou décongelé. |
| `opened_on` | date | Jour d'ouverture ; obligatoire si le lot est ouvert. |
| `frozen_on` | date | Jour de congélation **maison**. Vide pour un surgelé du commerce, dont la date imprimée s'applique (F5.4). |
| `thawed_on` | date | Jour de décongélation ; obligatoire si le lot est décongelé. |
| `effective_date` | date | Date effective (§4.1). |
| `location_id` | uuid | Emplacement, forcément du même foyer. |

**`movements`** : chaque retrait (CDC F4.6, F9).

| Colonne | Type | Règle |
|---|---|---|
| `id` | uuid | |
| `household_id` | uuid | |
| `product_id`, `label` | uuid, texte | Ce qui est sorti, recopié du lot. |
| `quantity` | entier | Au moins 1. |
| `reason` | `consumed`, `discarded` ou `other` | Consommé, jeté ou autre. Les retraits `other` ne comptent pas dans les statistiques. |
| `occurred_on` | date | Jour du retrait, à l'heure de Paris : regroupe les statistiques par mois (F9.1). |
| `effective_date` | date | Date effective du lot au moment du retrait : un retrait « consommé » dans les 2 jours avant cette date est un **produit sauvé** (F9.3). |

Les statistiques par catégorie (F9.2) passent par la fiche du produit.

**`recent_actions`** : les **5 dernières actions** de chaque foyer sur le stock, pour
« Annuler » (CDC F11). À chaque nouvelle action, celles qui dépassent les 5 plus récentes
sont supprimées (§4.4).

| Colonne | Type | Règle |
|---|---|---|
| `id` | uuid | Identifiant de l'action, que le bouton « Annuler » renvoie. |
| `household_id` | uuid | |
| `user_id` | uuid | Qui a fait l'action. Vidé si le compte est supprimé. |
| `kind` | `add`, `withdraw`, `open`, `move`, `edit` ou `cook` | Ajout, retrait, ouverture, déplacement, modification, « J'ai cuisiné ». |
| `lots_before` | JSON | Pour chaque lot touché, son contenu avant l'action, ou rien s'il a été créé par l'action. |
| `lots_after` | JSON | Pour chaque lot touché, son contenu après l'action, ou rien si l'action l'a supprimé. Permet de vérifier, avant d'annuler, que le lot n'a pas changé depuis. |
| `movement_ids` | liste d'uuid | Mouvements créés par l'action. |
| `created_at` | horodatage | Moment de l'action : ordre de la liste des dernières actions. |

### 3.6 Notifications

**`push_subscriptions`** : un abonnement par appareil et par compte (CDC F7.7).

| Colonne | Type | Règle |
|---|---|---|
| `id` | uuid | |
| `user_id` | uuid | |
| `endpoint` | texte | Adresse fournie par le service push du navigateur. **Unique**. |
| `p256dh`, `auth` | texte | Clés de chiffrement de l'abonnement : le contenu des notifications est illisible pour ce service. |
| `device_label` | texte | « Chrome sur Android », pour reconnaître l'appareil dans les réglages. |
| `last_used_at` | horodatage | Dernier envoi réussi. |

Désactiver les notifications sur un appareil supprime son abonnement. Un abonnement
refusé par le service push (appareil réinitialisé, appli désinstallée) est supprimé lui
aussi.

### 3.7 Recettes

Les conditions d'utilisation de Spoonacular encadrent strictement ce qui peut être gardé
(§4.7). Le modèle s'y tient.

**`recipes`** : uniquement ce que Spoonacular autorise à conserver sans limite de durée.

| Colonne | Type | Règle |
|---|---|---|
| `id` | entier | Identifiant de la recette chez Spoonacular. |
| `title` | texte | Titre d'origine, en anglais ; traduit à l'affichage. |
| `image_url` | texte | Photo. |

**`household_recipes`** : les recettes vues par un foyer, pour les reproposer quand le
service ne répond pas (F8.7).

| Colonne | Type | Règle |
|---|---|---|
| `household_id`, `recipe_id` | uuid, entier | Clé à deux colonnes. |
| `last_viewed_at` | horodatage | Dernière consultation. |
| `last_cooked_at` | horodatage | Dernier « J'ai cuisiné cette recette » (F10). |

## 4. Règles de fonctionnement

### 4.1 Date effective (CDC F6)

- Calculée par une fonction pure du domaine, d'après le tableau de priorités du CDC
  (décongelé, puis congelé maison, puis ouvert, puis date imprimée ou estimée).
- Chaque durée est cherchée dans cet ordre :
  1. la fiche produit ;
  2. le réglage du foyer pour la catégorie (`shelf_life_rules`) ;
  3. la catégorie.
- Recalculée et enregistrée à chaque ajout, ouverture, congélation, décongélation ou
  modification d'un lot (F6.4).
- Recalculée aussi pour tous les lots concernés quand un foyer modifie une durée
  dans ses réglages. La date estimée d'un lot déjà saisi ne bouge pas : elle a été
  proposée puis acceptée ou corrigée à l'ajout (F3.3).

### 4.2 Fusion et scission (CDC F4.3, F4.5)

- Deux lots du même foyer sont **identiques** s'ils ont les mêmes produit, nom libre,
  type de date, date imprimée, état, jours d'ouverture, de congélation et de
  décongélation, et le même emplacement. Les mêmes dates garantissent la même date
  effective.
- La base interdit deux lots identiques : un index unique porte sur ces colonnes, les
  valeurs vides comptant comme égales (`NULLS NOT DISTINCT`). Ajouter un lot identique
  à un lot existant augmente donc la quantité de celui-ci.
- Une action sur une partie d'un lot le scinde : ouvrir 1 yaourt sur 4 laisse un lot de 3
  fermés et ajoute 1 ouvert, qui rejoint un lot ouvert le même jour s'il en existe un.

### 4.3 Retrait (CDC F4.6, F12)

Un retrait crée un mouvement et diminue la quantité du lot, ou supprime le lot s'il n'en
reste rien. Le mouvement recopie ce dont les statistiques ont besoin (produit, nom libre,
date effective) : il reste juste même après la suppression du lot.

### 4.4 Annuler (CDC F11)

- **Enregistrement** : chaque action sur le stock (ajout, retrait, ouverture,
  déplacement, modification, « J'ai cuisiné ») enregistre, dans la même transaction,
  l'état d'avant des lots touchés et les mouvements créés. Elle ajoute une ligne à
  `recent_actions`, puis supprime celles du foyer au-delà des 5 plus récentes.
- **Sans limite de temps** : une action reste annulable tant qu'elle fait partie des 5
  dernières du foyer. Le bandeau affiché juste après l'action (F11.1) n'est qu'un
  raccourci : les 5 actions restent proposées dans la liste des dernières actions.
- **Pour tout le foyer** : n'importe quel membre peut annuler l'une des 5 dernières
  actions du foyer, quel que soit le membre qui l'a faite.
- **Conditions pour annuler** :
  - l'action fait toujours partie des 5 dernières du foyer ;
  - les lots qu'elle a touchés n'ont pas changé depuis : chacun est encore tel que
    l'action l'a laissé (`lots_after`), et un lot qu'elle a supprimé n'a pas été
    remplacé par un lot identique. La date effective n'entre pas dans la comparaison :
    elle change aussi quand le foyer modifie ses durées de conservation.
- **Ordre** : annuler les actions de la plus récente à la plus ancienne est donc
  toujours possible. Une action plus ancienne peut aussi être annulée seule, si les
  actions suivantes ont touché d'autres lots. Sinon, l'appli demande d'annuler d'abord
  les plus récentes : rétablir un lot modifié depuis effacerait ces modifications.
- **Ce que fait l'annulation**, en une transaction :
  1. elle supprime les lots créés par l'action ;
  2. elle rétablit les autres tels qu'ils étaient, y compris un lot supprimé par un
     retrait, et recalcule leur date effective avec les durées en vigueur ;
  3. elle supprime les mouvements créés, qui sortent ainsi des statistiques (F11.2) ;
  4. elle retire l'action de la liste.
- « J'ai cuisiné » s'annule d'un bloc, comme le demande F10.5.
- Si l'annulation n'est pas possible, l'appli dit pourquoi et ne touche à rien.
- **Migrations** : les actions enregistrées gardent une copie des lots. Une migration qui
  change la forme de la table `lots` doit donc aussi convertir ces copies, ou vider
  `recent_actions` : les actions en cours ne seraient alors plus annulables.

### 4.5 Notifications (CDC F7.6)

- Toutes les heures, cron-job.org appelle la route des notifications. Elle choisit les
  foyers dont c'est l'heure (`notify_hour`) et qui n'ont pas encore été prévenus ce
  jour-là (`last_notified_on`).
- Pour chacun de ces foyers, elle cherche les lots qui passent à l'orange ou au rouge, à
  partir de `effective_date` et des seuils du foyer.
- S'il y en a, elle envoie le résumé à tous les appareils abonnés des membres du foyer,
  puis note le jour de l'envoi. S'il n'y a rien à signaler, rien ne part.

### 4.6 Suppression du compte (CDC F1.5)

- Le compte, ses sessions et ses abonnements aux notifications sont supprimés.
- Le foyer, s'il n'a plus de membre, est supprimé avec tout son contenu : emplacements,
  lots, mouvements, réglages, habitudes, dernières actions, recettes vues.
- Les fiches que le compte a créées dans le catalogue commun restent, puisqu'elles
  appartiennent au catalogue (glossaire du CDC), mais elles ne sont plus reliées à lui.
- Les sauvegardes chiffrées de la base (bonnes pratiques §8) contiennent encore ces
  données jusqu'à leur expiration, au bout de 90 jours.

### 4.7 Recettes et conditions de Spoonacular (CDC F8)

Les [conditions d'utilisation de Spoonacular](https://spoonacular.com/food-api/terms)
(mises à jour le 16 avril 2026) imposent ceci :

- **Ce qu'on peut garder sans limite de durée** : seulement l'identifiant, le titre et la
  photo d'une recette. On peut aussi y relier ses propres données (recettes vues,
  cuisinées).
- **Ce qu'on ne peut pas garder** : tout le reste, ingrédients, étapes, informations
  nutritionnelles. Cela vaut aussi pour les données **transformées**, donc pour une
  traduction.
- **Mise en cache** : seulement avec leur accord écrit, et pour une heure au plus.
- **Fin d'utilisation** : si l'appli cesse d'utiliser Spoonacular, il faut effacer tout ce
  qui en vient. Ici, ce sont les tables `recipes` et `household_recipes`.
- **Source** : chaque recette affichée doit citer sa source d'origine, avec un lien.

Conséquences :

- **Traduction** : le détail d'une recette est demandé à Spoonacular et traduit à chaque
  consultation. Le quota de DeepL (500 000 caractères par mois) couvre environ 150 à 200
  consultations par mois, assez pour un usage personnel.
- **Exigence F8.6 retirée** : « une recette déjà traduite n'est pas retraduite » n'est
  plus possible. Le CDC est modifié en conséquence (v2.3).
- **Service indisponible ou quota atteint (F8.7)** : l'appli affiche les recettes déjà vues
  (titre et photo). Leur détail redevient accessible quand le service répond de nouveau.
- **Ce qui reste traduit et gardé** : seuls les textes qui sont les nôtres, comme
  l'ingrédient d'une fiche produit (`recipe_ingredient_en`). Une table de traductions
  n'est donc plus utile.

### 4.8 Open Food Facts

Les fiches copiées depuis Open Food Facts (F2.3) relèvent de sa licence ouverte (ODbL pour
les données, CC BY-SA pour les photos). La colonne `source` permet d'afficher la mention
« Données Open Food Facts » sur ces fiches, comme la licence le demande.

## 5. Index principaux

| Table | Index | Sert à |
|---|---|---|
| `products` | `barcode`, unique | Retrouver une fiche au scan (F2.2) |
| `products` | `search_text`, par trigrammes (`pg_trgm`) | Recherche par nom, même avec une faute de frappe (F3.1) |
| `lots` | `household_id`, `effective_date` | Tableau de bord trié par date (F7.1), notifications |
| `lots` | `household_id`, `product_id` | Lot le plus proche de sa date au scan « Retirer » (F12.3) |
| `lots` | Colonnes de fusion, unique (§4.2) | Fusion des lots identiques (F4.3) |
| `movements` | `household_id`, `occurred_on` | Statistiques par mois (F9.1) |
| `recent_actions` | `household_id`, `created_at` | Liste des dernières actions, suppression au-delà de 5 (F11) |
| `household_members` | `user_id`, unique | Retrouver le foyer d'une session |

## 6. Décisions

| # | Décision | Ce qui change par rapport aux documents validés |
|---|---|---|
| D1 | **Recettes** : on ne garde que l'identifiant, le titre et la photo ; le détail est redemandé et retraduit à chaque consultation (§4.7). | CDC : F8.6 retirée, F8.7 précisée. Choix techniques : plus de `recipe_cache` ni de `translation_cache`, quotas revus. |
| D2 | Les réglages du foyer sont des colonnes de `households`. | Remplace la table `household_settings` de l'aperçu : un foyer a toujours exactement un jeu de réglages. |
| D3 | Un lot disparaît quand sa quantité tombe à 0 ; les mouvements se suffisent à eux-mêmes (§4.3). | Précise l'aperçu. |
| D4 | La fusion des lots identiques est garantie par la base, par un index unique (§4.2). | Précise l'aperçu. |
| D5 | La date effective est enregistrée sur le lot et recalculée à chaque changement, y compris des durées du foyer (§4.1). | Précise F6.4. |
| D6 | « Annuler » porte sur les **5 dernières actions** du foyer, **sans limite de temps** ; une action ne s'annule que si les lots qu'elle a touchés n'ont pas changé depuis (§4.4). | Remplace `action_log` par `recent_actions`, limitée à 5 actions par foyer. CDC : F11.3 ajoutée. |
| D7 | **Restes maison** : une fiche commune « Reste maison » ; le nom libre (« lasagnes ») est enregistré sur le lot et reste propre au foyer. | Évite que des noms personnels entrent dans le catalogue commun. |
| D8 | Ordre des durées : fiche produit, puis réglage du foyer, puis catégorie. Les libellés des catégories sont dans `fr.json`. | Précise F6.1 et F6.2. |
| D9 | **Quantités en unités seulement** en V1 (CDC Q2). Ajouter plus tard des poids ou des volumes resterait possible sans casser l'existant. | Tranche Q2 (CDC v2.3). |
| D10 | À la suppression d'un compte, ses fiches restent dans le catalogue, détachées du compte ; les sauvegardes gardent ses données au plus 90 jours (§4.6). | Précise F1.5. |

## 7. Points ouverts

| # | Question | Quand la trancher |
|---|---|---|
| M1 | Valeurs des durées par catégorie et liste des catégories (CDC Q3). | Avant le développement de F6 |
| M2 | Qui peut corriger une fiche du catalogue commun (CDC Q1) : `created_by` le permettra. | Avant d'ouvrir l'appli à d'autres utilisateurs |
| M3 | Demander à Spoonacular l'accord écrit pour garder une heure les recettes consultées : cela éviterait de repayer une recette rouverte dans l'heure. Gain modeste. | À l'inscription à Spoonacular, si les quotas se révèlent justes |

## 8. Historique

| Version | Date | Changements |
|---|---|---|
| v1 | 10 décembre 2026 | Première rédaction, avant la PR de la base de données. |
| v1.1 | 10 décembre 2026 | Validé. « Annuler » : les 5 dernières actions restent annulables, sans limite de temps (D6, choix du propriétaire). |
