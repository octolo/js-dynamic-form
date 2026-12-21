# Exemples

Les quatre exemples affichent volontairement le même formulaire afin de
comparer les API d’intégration.

- `vanilla` utilise directement les fonctions de `js-dynamic-form`.
- `web-component` utilise l’élément `<js-dynamic-form>`. `<js-dynamic-field>` monte un champ seul.
- `react` est une application Vite utilisant le composant `DynamicForm`. `DynamicField` monte un champ seul.
- `vue` est une application Vite utilisant un Single-File Component.

Après `npm install`, les applications peuvent être lancées depuis la racine :

```bash
npm run dev:react
npm run dev:vue
```

Chaque commande construit d’abord les paquets locaux nécessaires, puis démarre
le serveur Vite correspondant. Les exemples Vanilla et Web Component peuvent
être ouverts directement en `file://` lorsque les bundles `browser` sont
présents.

Le préréglage Services (`#form/preferences`) est accessible depuis
`packages/builder/presets/index.html`. Il montre des champs
e-mail avec autant de services iconiques que l’on veut, à gauche ou à droite.
La préférence, le démarchage et la vérification n’y sont que des exemples.
Les symboles Unicode, Material Symbols et Font Awesome y sont présentés
séparément. Les bibliothèques externes sont chargées par la page, sans
devenir des dépendances de `js-dynamic-form`.
