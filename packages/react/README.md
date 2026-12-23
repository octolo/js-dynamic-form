# @octolo/js-dynamic-form-react

Composant React pour `@octolo/js-dynamic-form`. React et React DOM sont des
`peerDependencies` : ils ne sont pas inclus dans ce paquet. Le composant
monte le cœur dans un effet client et ne lit ni `window` ni `document`
pendant le rendu serveur.

```bash
npm install @octolo/js-dynamic-form @octolo/js-dynamic-form-react @octolo/js-overlay-react react react-dom
```

Le CSS du cœur reste à charger par l’application :

```js
import "@octolo/js-dynamic-form/base.css";
import "@octolo/js-dynamic-form/themes/default.css";
import "@octolo/js-overlay/style.css";
```

```tsx
import { DynamicField, DynamicForm } from "@octolo/js-dynamic-form-react";

<DynamicForm
  config={config}
  options={options}
  onChange={(values) => {}}
  onSubmit={(values, event) => {}}
  formRef={ref}
/>
```

Une nouvelle référence de `config` ou de `options` détruit le formulaire puis
le recrée. Le démontage appelle `destroyForm`.

`DynamicField` monte un champ seul. `field` reçoit la configuration complète,
et les autres propriétés la surchargent. `type` est un raccourci pour
`inputType`. `onChange` reçoit la valeur du champ. `formOptions` porte les
options globales de rendu. Le champ possède son propre `<form>` : placez-le
dans un conteneur quelconque, pas dans un autre formulaire.

```tsx
<DynamicField
  type="search"
  name="query"
  label="Recherche"
  placeholder="Rechercher"
  onChange={(value) => {}}
/>
```

Une nouvelle référence de `field` ou de `formOptions`, ou une propriété de
champ différente, détruit le champ puis le recrée. Le rendu serveur reste un
div vide.

L’exemple du dépôt est `examples/react/index.html`, après `npm run build`.
