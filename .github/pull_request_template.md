## Quoi et pourquoi

<!-- Ce que change la PR, en quelques phrases, et l'exigence concernée (ex. CDC F6). -->

## Comment tester sur l'aperçu Vercel

<!-- Étapes concrètes, sur téléphone si la fonctionnalité s'y prête. -->

1.

## Points d'attention

<!-- Choix discutables, limites connues, nouvelle dépendance ou nouveau service (justifier : 0 €, UE, sans Google, sans mise en pause). Sinon : « Aucun ». -->

## Définition de « terminé » (docs/04 §11)

- [ ] `pnpm verify` passe en local (lint, types, tests, secrets, vulnérabilités, construction)
- [ ] Tests de bout en bout passés en local, si l'interface change
- [ ] Tests ajoutés : règles du domaine, et test de régression pour toute correction de bug
- [ ] Commentaires utiles (le pourquoi) et JSDoc sur les fonctions exportées
- [ ] Textes de l'interface en français, dans `i18n/locales/fr.json`
- [ ] Aucun secret dans le code ; nouvelles variables ajoutées à `.env.example`
- [ ] Documentation mise à jour si besoin (CDC, choix techniques, README)
