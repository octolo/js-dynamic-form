# @octolo/js-dynamic-form

Dynamic form monorepo. Every integration uses the same core: they do not
reimplement rendering, validation, or value reading.

```text
packages/core            @octolo/js-dynamic-form
packages/builder         @octolo/js-dynamic-form-builder
packages/web-component   @octolo/js-dynamic-form-web-component
packages/react           @octolo/js-dynamic-form-react
packages/vue             @octolo/js-dynamic-form-vue
examples/vanilla
examples/web-component
examples/react
examples/vue
```

Install the core with `npm install @octolo/js-dynamic-form`. It remains
usable from JavaScript, without TypeScript. Declarations ship with every
package. The field, error, and template guide is in
[`packages/core/README.md`](packages/core/README.md).

CSS is never injected. Each page or application loads it itself:

```js
import "@octolo/js-dynamic-form/style.css";
import "@octolo/js-overlay/style.css";
```

`style.css` imports the structure, the default theme, and Glass. Choose the
theme with `{ theme: "glass" }`. `none` removes the visual theme and keeps
the surfaces of compound controls. `themeColor` and `themeTextColor` also
color `none`. Field radius and border width are set with the `radius` and
`borderWidth` options of `renderForm`, or on a node for a local override.

Configuration, styles, templates, widgets, and remote URLs are trusted
inputs. Details are in [`packages/core/README.md`](packages/core/README.md).

## Commands

From the repository root:

```bash
npm install
npm run typecheck
npm run build
npm test
npx playwright install chromium firefox webkit
npm run test:browser
npm run pack:check
make audit
```

`make audit` (or `npm run audit`) runs the Git whitespace check, lint,
TypeScript with unused declarations, Biome cognitive complexity (limit 15),
one build, Node tests with the experimental coverage report, Playwright
tests, package dry runs, and `npm audit`.
Install dependencies and Playwright browsers before running it.
Use Node 24, as for CI builds.

The audit continues after a failure and prints a final summary. It returns a
nonzero status if any check fails. Tests and package checks are skipped if
the build fails, so stale bundles are not reused.
The build regenerates browser bundles, preset data, and examples. Dependency
auditing requires access to the configured npm registry and also reports
development dependencies; it does not apply fixes.

Coverage is informational and covers the Node tests. The complexity check
fails on existing violations without changing the source. Its audit-only
configuration does not change the normal lint command.

Development and builds require Node.js 20.19+ or 22.12+.
The core package remains compatible with Node.js 18 and later.
Browser tests cover Chromium, Firefox, and WebKit, with a targeted automated
accessibility check on a representative form. That check does not replace a
manual audit. `npm run coverage` measures modules executed by Node; its
browser sample is separate and does not represent the full browser suite.

`npm run build` produces, in order, the core, the builder, the Web
Component, React, and Vue, then the React and Vue Vite applications.

The preset page opens directly, without a server:

- `packages/builder/presets/index.html`

It reuses the same browser as js-overlay: component, preset, and framework
choice (Vanilla, React, Vue), Builder / Playground / Code panels, and global
options with style presets.

`packages/core/browser`, `packages/builder/browser`, and
`packages/web-component/browser` are not ignored. When they are present,
the vanilla example, the Web Component example, and the presets work from
`file://` without a new build.

The demo development server starts with `npm run dev`.
React and Vue are also available as Vite apps through
`npm run dev:react` and `npm run dev:vue`. Details are in
[`examples/README.md`](examples/README.md).

## npm publishing

The five packages are published together by GitHub Actions, starting with
the core. For a first manual publish:

```bash
npm test
npm publish --workspace=@octolo/js-dynamic-form --access public
npm publish --workspace=@octolo/js-dynamic-form-builder --access public
npm publish --workspace=@octolo/js-dynamic-form-react --access public
npm publish --workspace=@octolo/js-dynamic-form-vue --access public
npm publish --workspace=@octolo/js-dynamic-form-web-component --access public
```

After pushing the workflow to GitHub, configure each npm package under
**Settings → Trusted Publisher → GitHub Actions**: organization `octolo`,
repository `js-dynamic-form`, file `publish.yml`, with **Allow npm publish**.
A new configuration must publish successfully within two days.
Protect release tags against unauthorized creation.

For a new version, give all five packages the same version, update their
core dependencies and the lockfile, then commit and push the changes.
Then create and push a matching tag, for example:

```bash
git tag v0.4.0
git push origin v0.4.0
```

The stable tag version must match all five packages and must not already be
published. The other packages must depend on the core at that version.

## Integrations

| Package | Role |
| --- | --- |
| [`@octolo/js-dynamic-form`](packages/core/README.md) | Rendering, validation, values |
| [`@octolo/js-dynamic-form-builder`](packages/builder/README.md) | Visual builder |
| [`@octolo/js-dynamic-form-web-component`](packages/web-component/README.md) | `<js-dynamic-form>`, `<js-dynamic-field>` |
| [`@octolo/js-dynamic-form-react`](packages/react/README.md) | `DynamicForm`, `DynamicField` |
| [`@octolo/js-dynamic-form-vue`](packages/vue/README.md) | Vue component |

React and Vue are `peerDependencies`. They are not included in the published
files of their packages.
