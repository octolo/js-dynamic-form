# @octolo/js-dynamic-form-react

React component for `@octolo/js-dynamic-form`. React and React DOM are
`peerDependencies`: they are not included in this package. The component
mounts the core in a client effect and does not read `window` or `document`
during server rendering.

```bash
npm install @octolo/js-dynamic-form @octolo/js-dynamic-form-react @octolo/js-overlay-react react react-dom
```

The host application still loads the core CSS:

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

A new `config` or `options` reference destroys the form and recreates it.
Unmounting calls `destroyForm`.

`DynamicField` mounts a single field. `field` receives the full configuration,
and the other properties override it. `type` is a shortcut for `inputType`.
`onChange` receives the field value. `formOptions` carries global render
options. The field owns its own `<form>`: place it in any container, not
inside another form.

```tsx
<DynamicField
  type="search"
  name="query"
  label="Search"
  placeholder="Search"
  onChange={(value) => {}}
/>
```

A new `field` or `formOptions` reference, or a different field property,
destroys the field and recreates it. Server rendering stays an empty div.

The repository example is `examples/react/index.html`, after `npm run build`.
