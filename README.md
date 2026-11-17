# js-dynamic-form

Monorepo du formulaire dynamique. Toutes les intégrations utilisent le même
cœur : elles ne réimplémentent ni le rendu, ni la validation, ni la lecture
des valeurs.

```text
packages/core            js-dynamic-form
packages/builder         js-dynamic-form-builder
packages/web-component   @js-dynamic-form/web-component
packages/react           @js-dynamic-form/react
packages/vue             @js-dynamic-form/vue
examples/vanilla
examples/web-component
examples/react
examples/vue
```

Le cœur s’installe avec `npm install js-dynamic-form`. Il reste utilisable
depuis JavaScript, sans TypeScript. Les déclarations accompagnent chaque
paquet. Le guide des champs, des erreurs et des templates est dans
[`packages/core/README.md`](packages/core/README.md).

Le CSS n’est jamais injecté. Chaque page ou application le charge elle-même :

```js
import "js-dynamic-form/base.css";
import "js-dynamic-form/themes/default.css";
```

`js-dynamic-form/themes/underline.css` est l’autre thème fourni.
`js-dynamic-form/style.css` importe la structure et le thème par défaut.

La configuration, les styles, les templates, les widgets et les URL distantes
sont des entrées de confiance. Le détail est dans
[`packages/core/README.md`](packages/core/README.md).

## Commandes

Depuis la racine du dépôt :

```bash
npm install
npm run typecheck
npm run build
npm test
```

`npm run build` produit, dans l’ordre, le cœur, le constructeur, le Web
Component, React et Vue, puis les applications Vite React et Vue.

Les démos suivantes s’ouvrent directement, sans serveur :

- `examples/vanilla/index.html`
- `examples/web-component/index.html`
- `packages/builder/presets/index.html`

`packages/core/browser`, `packages/builder/browser` et
`packages/web-component/browser` ne sont pas ignorés. Lorsqu’ils sont présents,
l’exemple vanilla, l’exemple Web Component et les préréglages du constructeur
fonctionnent en `file://` sans nouveau build.

React et Vue sont de petites applications Vite. Elles se lancent avec
`npm run dev:react` et `npm run dev:vue`. Le détail est dans
[`examples/README.md`](examples/README.md).

## Intégrations

| Paquet | Rôle |
| --- | --- |
| [`js-dynamic-form`](packages/core/README.md) | Rendu, validation, valeurs |
| [`js-dynamic-form-builder`](packages/builder/README.md) | Constructeur visuel |
| [`@js-dynamic-form/web-component`](packages/web-component/README.md) | `<js-dynamic-form>` |
| [`@js-dynamic-form/react`](packages/react/README.md) | Composant React |
| [`@js-dynamic-form/vue`](packages/vue/README.md) | Composant Vue |

React et Vue sont des `peerDependencies`. Ils ne sont pas inclus dans les
fichiers publiés de leurs paquets.
