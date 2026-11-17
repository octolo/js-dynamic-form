# Analyse statique

Suite lancée sur les sources (`packages/core/src`, `packages/builder/src`, `packages/builder/presets`, `scripts`, `test`). Les bundles `browser/` sont générés, ils ne sont pas analysés. Les outils ont tourné hors du dépôt : rien n’a été ajouté à `package.json`.

| Outil | Rôle |
|---|---|
| ESLint 9, règles recommandées | variables inutilisées, code inatteignable |
| eslint-plugin-sonarjs | complexité cognitive, ternaires et templates imbriqués |
| Knip | fichiers et exports jamais importés |

Seuils utilisés : complexité cyclomatique 12, complexité cognitive 15, 80 lignes par fonction, profondeur 4, 5 paramètres.

## Complexité

Le moteur et le builder sont sous les seuils. `createFormBuilder` ne garde que l’état et le câblage. Le formulaire d’édition, l’enregistrement et la structure sont des fonctions séparées, une par cas.
