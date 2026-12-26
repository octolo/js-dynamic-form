# @octolo/js-dynamic-form-vue

Vue component for `@octolo/js-dynamic-form`. Vue is a `peerDependency`: it is
not included in this package. The core mounts in `onMounted` and is not
touched during server rendering.

```bash
npm install @octolo/js-dynamic-form @octolo/js-dynamic-form-vue @octolo/js-overlay-vue vue
```

The host application still loads the core CSS:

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

`change` receives the values. `submit` receives the values and the
`SubmitEvent`. The component watches `config` and `options` references,
without a deep walk. A change destroys the form and recreates it. Unmounting
calls `destroyForm`.

`DynamicField` creates a standalone field. Pass the full config with `field`,
or use field attributes directly; those attributes override `field` values.
`type` is a shortcut for `inputType`. `change` emits the field value alone.

```vue
<DynamicField
  type="select"
  name="countries"
  label="Country"
  :multiple="true"
  appearance="dual-list"
  :options="countries"
  @change="onCountryChange"
/>
```

The built-in multiple list uses `appearance="dual-list"`. `widget` registers
a custom widget in `options.widgets`. Because `DynamicField` uses a
standalone form to initialize advanced fields, do not place it inside another
`<form>`. For fields in an existing form, use `DynamicForm` and its `config`
property.
Global render options (templates, messages, widgets) go through
`form-options`, so they are not confused with `select` field options.

The repository example is `examples/vue/index.html`, after `npm run build`.
