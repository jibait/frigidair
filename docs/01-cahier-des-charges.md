# Cahier des charges fonctionnel : Frigid'air

| | |
|---|---|
| Version | v2.3 (voir l'historique en fin de document) |
| Date | 10 décembre 2026 |
| Statut | Validé |
| Nom de l'appli | Frigid'air |

Ce document décrit **ce que fait l'appli**, pas comment elle est construite. Les choix
techniques sont traités à part (étape 3, `03-choix-techniques.md`).

---

## 1. Contexte et objectifs

On oublie ce qu'il y a au frigo, au congélateur et dans les placards ; des produits
dépassent leur date et finissent à la poubelle.

L'appli doit permettre de :

1. **Savoir ce qu'on a et où** : un stock à jour, alimenté par scan du code-barres.
2. **Être prévenu avant la péremption**, avec une date qui tient compte de l'état réel du
   produit (ouvert, congelé, décongelé).
3. **Cuisiner en priorité ce qui arrive en date**, grâce à des recettes adaptées.
4. **Mesurer le gaspillage** pour le réduire.

Indicateurs de réussite :

- Ajouter un produit déjà connu prend moins de 15 secondes.
- La part des produits jetés baisse au fil des mois (visible dans les statistiques).

## 2. Utilisateurs

- Les données appartiennent à un **foyer**. Chaque compte est rattaché à un foyer.
- **V1** : un seul utilisateur en pratique, mais l'appli gère déjà plusieurs comptes. Chaque
  nouveau compte a son propre foyer, et un foyer ne voit jamais le stock d'un autre.
- **Plus tard** : inviter d'autres personnes dans son foyer (rôles propriétaire / membre).
- Usage principal sur **téléphone** (scan au retour des courses, consultation en cuisine) ;
  l'ordinateur doit aussi fonctionner.

## 3. Glossaire

| Terme | Définition |
|---|---|
| **Produit** | Fiche du catalogue : nom, marque, photo, catégorie… Identifiée par son code-barres quand il existe. |
| **Catalogue commun** | Ensemble des fiches produits, partagé par tous les comptes. Une fiche créée à la main y reste définitivement. |
| **Lot** | Ligne du stock : un produit, une quantité, une date, un état, un emplacement (ex. 4 yaourts nature au 12/12, frigo, fermés). |
| **Emplacement** | Lieu de rangement : frigo, congélateur, placard, cave… Chaque emplacement a un type : réfrigéré, congélateur ou ambiant. |
| **DLC** | Date limite de consommation, « à consommer jusqu'au ». Dépassée, le produit est à jeter. |
| **DDM** | Date de durabilité minimale, « à consommer de préférence avant ». Dépassée, le produit reste en général consommable. |
| **Date estimée** | Date proposée par l'appli pour un produit sans date imprimée (fruits, légumes, restes maison). |
| **Date effective** | Date limite calculée par l'appli à partir de la date imprimée et de l'état du lot (voir §6). |
| **Retrait** | Sortie de tout ou partie d'un lot du stock, avec un motif : consommé, jeté ou autre (donné, erreur de saisie…). |
| **Mouvement** | Trace d'un retrait (date, quantité, motif). Les retraits « consommé » et « jeté » alimentent les statistiques. |

## 4. Périmètre

### 4.1 Version 1

| # | Fonctionnalité | Priorité |
|---|---|---|
| F1 | Comptes et foyer | Indispensable |
| F2 | Scan du code-barres et catalogue produits (Open Food Facts + fiches créées à la main) | Indispensable |
| F3 | Produits sans code-barres (fruits, légumes, vrac, restes maison) | Indispensable |
| F4 | Stock en lots avec quantité | Indispensable |
| F5 | Emplacements personnalisables | Indispensable |
| F6 | États ouvert / congelé / décongelé et calcul de la date effective | Indispensable |
| F7 | Tableau de bord et notifications push | Indispensable |
| F8 | Recettes à partir des produits qui arrivent en date, avec filtres, en français | Indispensable |
| F9 | Statistiques anti-gaspi | Indispensable |
| F10 | « J'ai cuisiné cette recette » : retirer les ingrédients du stock | Indispensable |
| F11 | Annuler les dernières actions | Indispensable |
| F12 | Retirer un produit du stock à tout moment, y compris en scannant son code-barres | Indispensable |

### 4.2 Plus tard

- Liste de courses.
- Mode hors ligne (scanner sans réseau, synchroniser ensuite).
- Invitation de membres dans un foyer.
- Lecture de la date imprimée par photo.

### 4.3 Hors périmètre

- Autres langues que le français (mais les textes de l'appli sont centralisés pour le permettre un jour).

## 5. Exigences fonctionnelles

### F1. Comptes et foyer

- F1.1 Inscription et connexion par **e-mail et mot de passe**, avec vérification de
  l'adresse e-mail et réinitialisation du mot de passe oublié.
- F1.2 À l'inscription, un foyer est créé automatiquement ; le compte en est propriétaire.
- F1.3 Un compte ne voit et ne modifie que le stock, les emplacements, les réglages et les
  statistiques de son foyer.
- F1.4 Profil du foyer : nombre de personnes, régimes et allergies, seuils d'alerte, heure
  de notification.
- F1.5 Suppression du compte et de toutes ses données personnelles.

### F2. Scan et catalogue produits

- F2.1 Le scan ouvre la caméra du téléphone et lit les codes-barres des produits (EAN-13, EAN-8).
- F2.2 Recherche du code, dans l'ordre : catalogue commun, puis Open Food Facts, puis
  formulaire de création de fiche.
- F2.3 Une fiche trouvée dans Open Food Facts est copiée dans le catalogue commun.
- F2.4 Une fiche créée à la main est enregistrée dans le catalogue commun : au prochain scan
  de ce code, par n'importe quel compte, elle est retrouvée directement.
- F2.5 Contenu d'une fiche : nom, marque, photo, contenance, catégorie, **nom générique**
  (ex. « yaourt nature »), **ingrédient pour les recettes**, durées de conservation
  spécifiques (facultatives, voir §6).
- F2.6 Le nom générique et l'ingrédient pour les recettes sont proposés automatiquement et
  restent corrigeables.
- F2.7 **Mode rafale** : après l'ajout d'un produit, la caméra reste ouverte pour scanner le
  suivant (retour de courses).
- F2.8 Pour un produit déjà scanné, l'appli propose l'emplacement utilisé la dernière fois.
- F2.9 Saisie manuelle du code si la caméra n'arrive pas à le lire.

### F3. Produits sans code-barres

- F3.1 Ajout par recherche dans le catalogue par nom (« tomates », « reste de lasagnes »).
- F3.2 Le catalogue est pré-rempli avec les fruits, légumes et produits frais courants, chacun
  avec une durée de conservation par défaut.
- F3.3 Pour un produit sans date imprimée, l'appli propose une **date estimée** (aujourd'hui
  + durée par défaut), modifiable.
- F3.4 **Reste maison** : nom libre, date de préparation, durée par défaut (ex. 3 jours au frigo).

### F4. Stock en lots

- F4.1 Un lot = produit + quantité + date (DLC, DDM ou estimée) + état + emplacement.
- F4.2 La quantité est un nombre d'unités (paquets, pièces), 1 par défaut.
- F4.3 Ajouter un produit identique à un lot existant (même produit, même date, même état,
  même emplacement) augmente la quantité de ce lot au lieu d'en créer un nouveau.
- F4.4 Actions sur un lot : **retirer** (consommé, jeté ou autre, voir F12), **ouvrir**,
  **déplacer** (dont congeler / décongeler, voir F5.3).
- F4.5 Chaque action porte sur une quantité choisie (1 par défaut). Si elle ne concerne
  qu'une partie du lot, le lot est scindé (ex. ouvrir 1 yaourt sur 4 donne un lot « ouvert »
  de 1 et un lot « fermé » de 3).
- F4.6 Chaque retrait enregistre un **mouvement** (date, quantité, motif). Les motifs
  « consommé » et « jeté » alimentent les statistiques ; le motif « autre » n'y est pas compté.
- F4.7 Recherche et filtres du stock : par nom, emplacement, état, urgence.
- F4.8 Modifier un lot (date, quantité, emplacement) en cas d'erreur de saisie.

### F5. Emplacements

- F5.1 Emplacements de départ : Frigo (réfrigéré), Congélateur (congélateur), Placard (ambiant).
- F5.2 Ajouter, renommer, supprimer des emplacements (2e congélateur, cave, garage…), chacun
  avec son type. Un emplacement qui contient des lots ne peut pas être supprimé tant qu'ils
  n'ont pas été déplacés.
- F5.3 **Déplacer un lot vers un emplacement de type congélateur le congèle** (date de
  congélation = aujourd'hui) ; **le sortir d'un congélateur le décongèle**. Pas de double saisie.
- F5.4 À l'ajout direct d'un produit dans un congélateur, l'appli demande s'il s'agit d'un
  **surgelé du commerce** (la date imprimée s'applique) ou d'un **produit congelé maison**
  (règle de congélation). Le choix est pré-sélectionné selon la catégorie du produit.

### F6. Date effective

Règles de calcul, par ordre de priorité :

| Situation | Date effective |
|---|---|
| Décongelé | date de décongélation + durée après décongélation (ex. 1 jour) |
| Congelé maison | date de congélation + durée de congélation de la catégorie (ex. viande 6 mois) |
| Ouvert | la plus proche entre la date imprimée et date d'ouverture + durée après ouverture (ex. lait 3 jours) |
| Autre cas | date imprimée ou date estimée |

Règles complémentaires :

- F6.1 Les durées (après ouverture, au congélateur, après décongélation, sans date imprimée)
  sont définies **par catégorie**, pré-remplies avec des valeurs indicatives et modifiables
  dans les réglages du foyer.
- F6.2 Une durée saisie sur la fiche produit (ex. mention « à consommer dans les 5 jours
  après ouverture » sur l'emballage) l'emporte sur celle de la catégorie.
- F6.3 Avertissement (non bloquant) si l'on congèle un produit dont la DLC est dépassée, ou
  si l'on recongèle un produit décongelé.
- F6.4 La date effective est recalculée à chaque changement d'état ou de date.

### F7. Tableau de bord et notifications

- F7.1 Écran d'accueil : compteurs (dépassés, aujourd'hui et demain, cette semaine) puis
  liste des lots triée par date effective.
- F7.2 Niveaux d'urgence, seuils réglables :

  | Niveau | Seuil par défaut |
  |---|---|
  | Rouge | date dépassée ou J-1 |
  | Orange | J-3 |
  | Vert | au-delà |

- F7.3 L'urgence n'est jamais indiquée par la couleur seule : texte « J-1 », « dépassé
  depuis 2 j » et icône.
- F7.4 DDM ou date estimée dépassée : badge « à vérifier » plutôt que « périmé ».
- F7.5 Un lot dont la date est dépassée propose directement « Retirer », avec le motif
  « jeté » pré-sélectionné pour une DLC, et au choix « consommé » ou « jeté » pour une DDM.
- F7.6 **Notification push quotidienne**, au plus une par jour, à l'heure choisie (défaut
  18 h) : résumé des lots qui passent à l'orange ou au rouge. Aucune notification si rien
  à signaler.
- F7.7 Notifications activables ou désactivables par appareil.
- F7.8 Toucher la notification ouvre la liste des lots concernés, avec un accès direct aux
  recettes.

### F8. Recettes

- F8.1 Point de départ : les lots les plus urgents, sélectionnés automatiquement ;
  l'utilisateur peut ajouter ou retirer des ingrédients avant de lancer la recherche.
- F8.2 Filtres :
  - **régimes et allergies** (enregistrés dans le profil du foyer, appliqués par défaut) ;
  - **temps de préparation** maximum ;
  - **type de plat** (entrée, plat, dessert, soupe…) ;
  - **nombre de personnes** (défaut = taille du foyer, quantités recalculées).
- F8.3 Chaque résultat montre : titre, photo, temps, ingrédients du stock utilisés (avec
  leur urgence), ingrédients manquants.
- F8.4 Les résultats qui utilisent le plus de produits urgents et demandent le moins
  d'ingrédients manquants sont proposés en premier.
- F8.5 Le détail de la recette (titre, ingrédients, étapes) est affiché **en français**,
  traduit automatiquement, avec un lien vers la source.
- F8.6 ~~Une recette déjà traduite n'est pas retraduite.~~ Retirée : les conditions de
  Spoonacular interdisent de garder le contenu d'une recette, même traduit. Le détail est
  redemandé et traduit à chaque consultation (modèle de données §4.7).
- F8.7 Si le service de recettes n'est plus disponible ou si le quota du jour est atteint,
  l'appli le dit clairement et affiche les recettes déjà consultées (titre et photo) ; leur
  détail redevient accessible quand le service répond de nouveau.
- F8.8 Le détail d'une recette propose le bouton « J'ai cuisiné cette recette » (voir F10).

### F9. Statistiques anti-gaspi

- F9.1 Par mois : nombre d'unités consommées et jetées, taux de gaspillage, évolution.
- F9.2 Produits et catégories les plus souvent jetés.
- F9.3 « Produits sauvés » : consommés dans les 2 jours avant leur date effective.
- F9.4 Les statistiques sont calculées à partir des mouvements (F4.6).

### F10. « J'ai cuisiné cette recette »

- F10.1 Le bouton liste les produits du stock utilisés par la recette.
- F10.2 Pour chacun, un choix pré-rempli et modifiable : retirer 1 unité (par défaut),
  retirer tout le lot, marquer comme ouvert, ou ne rien changer.
- F10.3 Les lots dont la date effective est la plus proche sont utilisés en premier.
- F10.4 Les retraits sont enregistrés avec le motif « consommé » et comptent dans les
  statistiques, y compris les « produits sauvés ».
- F10.5 L'ensemble s'annule en une seule fois (F11).

### F11. Annuler les dernières actions

- F11.1 Après chaque action sur le stock (ajout, retrait, ouverture, déplacement, « J'ai
  cuisiné »), un bandeau « Annuler » reste affiché quelques secondes.
- F11.2 Annuler rétablit exactement l'état précédent : quantités, lots scindés ou
  fusionnés, dates effectives, et mouvements (qui sortent des statistiques).
- F11.3 Les **5 dernières actions** du foyer restent annulables, **sans limite de temps**,
  depuis la liste des dernières actions (qui, quand, quoi). Une action ne s'annule que si
  les produits qu'elle a touchés n'ont pas changé depuis ; sinon, l'appli propose
  d'annuler d'abord les plus récentes.

### F12. Retirer un produit à tout moment

- F12.1 Un lot peut être retiré, en tout ou partie, à tout moment, quels que soient son
  état et sa date, et pas seulement quand il arrive en date.
- F12.2 Trois accès : un geste rapide sur la ligne dans la liste du stock, le détail du lot,
  ou **le scan de son code-barres** en mode « Retirer ».
- F12.3 Au scan, si plusieurs lots du même produit existent, l'appli propose celui dont la
  date effective est la plus proche ; on peut en choisir un autre.
- F12.4 Motif pré-sélectionné selon la situation : « consommé » par défaut, « jeté » si la
  DLC est dépassée, « autre » au choix (donné, erreur de saisie…).
- F12.5 Quantité retirée : 1 par défaut, ou tout le lot en un geste.

## 6. Parcours clés

1. **Retour de courses** : ouvrir le scan → produit reconnu → saisir la date (le type DLC /
   DDM est proposé), emplacement pré-sélectionné → valider → la caméra reste ouverte pour
   le produit suivant.
2. **Produit inconnu** : le scan ne trouve rien → formulaire court (nom, marque, catégorie,
   photo facultative) → la fiche est créée pour toujours → ajout au stock.
3. **Le soir** : notification « 2 produits à consommer demain » → liste → « Recettes avec
   ces produits » → filtres → recette en français → après le repas, « J'ai cuisiné cette
   recette » → les ingrédients utilisés sont retirés du stock.
4. **J'ouvre une brique de lait** : action « Ouvrir » → la date effective passe à J+3.
5. **Je congèle un steak** : « Déplacer » vers Congélateur → nouvelle date effective (6 mois).
6. **Je finis un paquet de biscuits** : scan en mode « Retirer » (ou geste sur la ligne du
   stock) → le lot le plus proche de sa date est proposé → motif « consommé » → la quantité
   diminue de 1.
7. **Fin de mois** : statistiques, produits les plus jetés.

## 7. Exigences non fonctionnelles

| Domaine | Exigence |
|---|---|
| Ergonomie | Conçue pour le téléphone d'abord, utilisable à une main ; fonctionne aussi sur ordinateur. |
| Installation | Installable sur l'écran d'accueil d'Android et d'iPhone, comme une appli. |
| Rapidité | Fiche affichée moins de 2 s après le scan (réseau correct) ; produit connu ajouté en moins de 15 s. |
| Accessibilité | Contrastes suffisants (niveau AA), zones tactiles d'au moins 44 px, information jamais portée par la seule couleur. |
| Langue | Français. |
| Sécurité | Connexion chiffrée (HTTPS), isolation stricte des données entre foyers, clés des services tiers jamais exposées dans le navigateur. |
| Données personnelles (RGPD) | Données minimales (e-mail), hébergement dans l'Union européenne de préférence, suppression du compte possible. |
| Résilience | Si Open Food Facts ou le service de recettes est indisponible, le reste de l'appli fonctionne (stock, saisie manuelle, tableau de bord). |
| Sans réseau | Message clair ; pas de saisie hors ligne en V1. |
| Coût | 0 € de fonctionnement pour un usage personnel, dans les offres gratuites des services. |
| Sauvegarde | Sauvegarde régulière de la base de données. |

## 8. Contraintes déjà exprimées

- Hébergement dans le cloud, sur des offres gratuites.
- Fiches produits fournies par **Open Food Facts**.
- Recettes fournies par **Spoonacular**, traduites en français dans l'appli.
- Scan par la caméra du téléphone, qui impose une connexion HTTPS.
- Alertes par tableau de bord et notifications push.

## 9. Critères d'acceptation de la V1

- [ ] Je crée un compte ; mon foyer et ses trois emplacements de départ existent.
- [ ] Je scanne un produit connu d'Open Food Facts et je l'ajoute au frigo avec sa date en
      moins de 15 s.
- [ ] Je scanne un produit inconnu, je crée sa fiche ; au scan suivant il est reconnu.
- [ ] J'ajoute 3 tomates sans code-barres ; une date estimée m'est proposée.
- [ ] J'ouvre 1 yaourt sur 4 : deux lots apparaissent, avec des dates effectives différentes.
- [ ] Je déplace un lot au congélateur : il est congelé et sa date effective change.
- [ ] Un lot à J-1 apparaît en rouge sur l'accueil et déclenche la notification du soir.
- [ ] Je lance une recherche de recettes depuis les produits urgents, filtrée « végétarien,
      moins de 30 min » ; la recette s'affiche en français.
- [ ] Après une recette, « J'ai cuisiné cette recette » retire les ingrédients utilisés et
      les compte comme consommés.
- [ ] Je retire un paquet de biscuits en scannant son code-barres : le lot dont la date est
      la plus proche diminue de 1.
- [ ] Je retire un lot saisi par erreur avec le motif « autre » : il ne compte pas dans les
      statistiques.
- [ ] Après une action faite par erreur, « Annuler » rétablit le stock et les statistiques
      tels qu'avant, même si d'autres actions ont suivi, tant qu'elle fait partie des 5
      dernières.
- [ ] Après avoir jeté et consommé des produits, les statistiques du mois sont à jour.
- [ ] Un second compte ne voit rien du stock du premier.

## 10. Points ouverts

| # | Question | Quand la trancher |
|---|---|---|
| Q1 | Qui peut corriger une fiche du catalogue commun créée par un autre compte ? | Avant d'ouvrir l'appli à d'autres utilisateurs |
| Q2 | ~~Quantités en poids ou volume, ou seulement en unités ?~~ Tranché : en unités seulement pour la V1 (F4.2) ; « J'ai cuisiné » (F10) retire des unités entières ou marque le produit ouvert. Poids et volumes restent possibles plus tard. | Modèle de données (D9) |
| Q3 | Valeurs par défaut des durées de conservation par catégorie : liste et source à valider. | Avant le développement de F6 |
| Q4 | ~~Mode de connexion.~~ Tranché : e-mail + mot de passe (voir F1.1). | Choix techniques |
| Q5 | ~~Nom de l'appli.~~ Tranché : « Frigid'air » (disponibilité du nom à vérifier avant toute diffusion publique). | Charte graphique |

## 11. Historique

| Version | Date | Changements |
|---|---|---|
| v1 | 3 décembre 2026 | Première rédaction. |
| v2 | 3 décembre 2026 | « J'ai cuisiné cette recette » (F10) et « Annuler » (F11) deviennent indispensables ; ajout de F12 « Retirer un produit à tout moment » ; listes « Plus tard » et « Hors périmètre » réduites. |
| v2.1 | 3 décembre 2026 | Cahier des charges validé ; nom de l'appli choisi : Frigid'air. |
| v2.2 | 3 décembre 2026 | Mode de connexion tranché avec les choix techniques : e-mail + mot de passe (F1.1, Q4). |
| v2.3 | 10 décembre 2026 | Validé avec le [modèle de données](05-modele-de-donnees.md). F8.6 retirée et F8.7 précisée : les conditions de Spoonacular interdisent de garder le contenu des recettes. F11 : les 5 dernières actions restent annulables, sans limite de temps (F11.3). Q2 tranchée : quantités en unités seulement. |
