# Tokens de la charte graphique

`tokens.json` est une **copie conforme** du fichier `project/tokens.json` de la charte
graphique (lien dans le README principal) : couleurs des thèmes clair et sombre,
styles de texte, espacements, arrondis, ombres. On ne le modifie pas ici : on le
modifie dans la charte, puis on le recopie.

## Mettre à jour

1. Copier le nouveau `tokens.json` de la charte à la place de celui-ci.
2. Lancer `pnpm tokens` : régénère `app/assets/css/tokens.css`.
3. Commiter les deux fichiers ensemble. Un test unitaire fait échouer `pnpm verify`
   si la feuille de style ne correspond plus à `tokens.json`.

## Utiliser les tokens dans l'interface

Chaque token devient une variable CSS du même nom (`--brand`, `--urgent-bg`,
`--radius-md`…), qui change de valeur avec le thème. Des utilitaires Tailwind portent
les mêmes noms :

| Token | Utilitaires |
|---|---|
| Couleurs | `bg-brand`, `text-ink`, `text-ink-secondary`, `border-line`, `bg-urgent-bg`… |
| Styles de texte | `text-title`, `text-body-strong`, `text-caption`… (taille, interligne et graisse) |
| Arrondis | `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-pill` |
| Ombres | `shadow-(--shadow-card)`, `shadow-(--shadow-sheet)` |
| Espacements | grille de 4 px : `space-4` = `p-4`, `gap-4`… |

Les composants Nuxt UI reçoivent les mêmes couleurs : `app/assets/css/main.css` relie
leurs variables (`--ui-primary`, `--ui-bg`…) aux tokens.
