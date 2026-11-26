# @octolo/js-dynamic-form-react

Composant React pour `@octolo/js-dynamic-form`. React et React DOM sont des
`peerDependencies` : ils ne sont pas inclus dans ce paquet. Le composant
monte le cœur dans un effet client et ne lit ni `window` ni `document`
pendant le rendu serveur.

```bash
npm install @octolo/js-dynamic-form @octolo/js-dynamic-form-react react react-dom
```

Le CSS du cœur reste à charger par l’application :

```js
import "@octolo/js-dynamic-form/base.css";
import "@octolo/js-dynamic-form/themes/default.css";
```

```tsx
import { DynamicForm } from "@octolo/js-dynamic-form-react";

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

L’exemple du dépôt est `examples/react/index.html`, après `npm run build`.
