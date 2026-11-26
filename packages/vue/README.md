# @octolo/js-dynamic-form-vue

Composant Vue pour `@octolo/js-dynamic-form`. Vue est une `peerDependency` : elle
n’est pas incluse dans ce paquet. Le cœur est monté dans `onMounted` et n’est
pas touché pendant le rendu serveur.

```bash
npm install @octolo/js-dynamic-form @octolo/js-dynamic-form-vue vue
```

Le CSS du cœur reste à charger par l’application :

```js
import "@octolo/js-dynamic-form/base.css";
import "@octolo/js-dynamic-form/themes/default.css";
```

```vue
<DynamicForm
  :config="config"
  :options="options"
  @change="onChange"
  @submit="onSubmit"
/>
```

```ts
import { DynamicForm } from "@octolo/js-dynamic-form-vue";
```

`change` reçoit les valeurs. `submit` reçoit les valeurs et le `SubmitEvent`.
Le composant observe les références de `config` et `options`, sans parcours
profond. Un changement détruit le formulaire puis le recrée. Le démontage
appelle `destroyForm`.

L’exemple du dépôt est `examples/vue/index.html`, après `npm run build`.
