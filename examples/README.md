# Examples

The four examples intentionally render the same form so the integration APIs
can be compared.

- `vanilla` uses the `js-dynamic-form` functions directly.
- `web-component` uses the `<js-dynamic-form>` element. `<js-dynamic-field>` mounts a single field.
- `react` is a Vite app that uses the `DynamicForm` component. `DynamicField` mounts a single field.
- `vue` is a Vite app that uses a Single-File Component.

After `npm install`, the apps can be started from the root:

```bash
npm run dev:react
npm run dev:vue
```

Each command first builds the required local packages, then starts the
matching Vite server. The Vanilla and Web Component examples can be opened
directly from `file://` when the `browser` bundles are present.

The Services preset (`#form/preferences`) is available from
`packages/builder/presets/index.html`. It shows email fields with as many
icon services as needed, on the left or the right.
Preference, outreach, and verification are only examples there.
Unicode symbols, Material Symbols, and Font Awesome are shown separately.
External libraries are loaded by the page and do not become
`js-dynamic-form` dependencies.
