# @octolo/js-dynamic-form-vue

Composant Vue pour `@octolo/js-dynamic-form`. Vue est une `peerDependency` : elle
n’est pas incluse dans ce paquet. Le cœur est monté dans `onMounted` et n’est
pas touché pendant le rendu serveur.

```bash
npm install @octolo/js-dynamic-form @octolo/js-dynamic-form-vue @octolo/js-overlay-vue vue
```

Le CSS du cœur reste à charger par l’application :

```js
import "@octolo/js-dynamic-form/base.css";
import "@octolo/js-dynamic-form/themes/default.css";
import "@octolo/js-overlay/style.css";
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
import { DynamicField, DynamicForm } from "@octolo/js-dynamic-form-vue";
```

`change` reçoit les valeurs. `submit` reçoit les valeurs et le `SubmitEvent`.
Le composant observe les références de `config` et `options`, sans parcours
profond. Un changement détruit le formulaire puis le recrée. Le démontage
appelle `destroyForm`.

`DynamicField` crée un champ autonome. On peut lui passer la config complète
avec `field`, ou utiliser les attributs du champ directement ; ces attributs
surchargent les valeurs de `field`. `type` est un raccourci pour `inputType`.
`change` émet la valeur du champ seul.

```vue
<DynamicField
  type="select"
  name="countries"
  label="Pays"
  :multiple="true"
  appearance="dual-list"
  :options="countries"
  @change="onCountryChange"
/>
```

La liste multiple intégrée utilise `appearance="dual-list"` ; `widget` sert à
enregistrer un widget personnalisé dans `options.widgets`. Comme `DynamicField`
utilise un formulaire autonome pour initialiser les champs avancés, ne le placez
pas dans un autre `<form>`. Pour les champs d’un formulaire existant, utilisez
`DynamicForm` et sa propriété `config`.
Les options globales de rendu (templates, messages, widgets) se passent avec
`form-options`, pour ne pas les confondre avec les options d’un champ `select`.

L’exemple du dépôt est `examples/vue/index.html`, après `npm run build`.
