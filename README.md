# @octolo/js-dynamic-form

Monorepo du formulaire dynamique. Toutes les intégrations utilisent le même
cœur : elles ne réimplémentent ni le rendu, ni la validation, ni la lecture
des valeurs.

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

Le cœur s’installe avec `npm install @octolo/js-dynamic-form`. Il reste utilisable
depuis JavaScript, sans TypeScript. Les déclarations accompagnent chaque
paquet. Le guide des champs, des erreurs et des templates est dans
[`packages/core/README.md`](packages/core/README.md).

Le CSS n’est jamais injecté. Chaque page ou application le charge elle-même :

```js
import "@octolo/js-dynamic-form/style.css";
import "@octolo/js-overlay/style.css";
```

`style.css` importe la structure, le thème par défaut et Glass. Le thème se
choisit avec `{ theme: "glass" }` ; `none` retire le thème visuel et conserve
les surfaces des contrôles composés. `themeColor` et `themeTextColor`
colorent aussi `none`. Le rayon et
l’épaisseur de bordure des champs se règlent avec les options `radius` et
`borderWidth` de `renderForm`, ou sur un nœud pour un override local.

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
npx playwright install chromium firefox webkit
npm run test:browser
npm run pack:check
make audit
```

`make audit` (ou `npm run audit`) enchaîne le contrôle des espaces Git, le
lint, TypeScript avec les déclarations inutilisées, la complexité cognitive
Biome (limite 15), un build, les tests Node avec le rapport de couverture
expérimental, les tests Playwright, les dry-run de paquets et `npm audit`.
Installez les dépendances et les navigateurs Playwright avant de le lancer.
Utilisez Node 24, comme pour les builds CI.

L’audit continue après un échec et affiche un résumé final. Il renvoie un
statut non nul si un contrôle échoue. Les tests et le contrôle des paquets
sont ignorés si le build échoue, pour ne pas réutiliser d’anciens bundles.
Le build régénère les bundles navigateur, les données de préréglages et les
exemples. L’audit des dépendances exige l’accès au registre npm configuré
et signale aussi les dépendances de développement ; il n’applique aucun
correctif.

La couverture est informative et porte sur les tests Node. Le contrôle de
complexité échoue sur les violations existantes sans modifier les sources.
Sa configuration d’audit ne change pas la commande de lint habituelle.

Le développement et le build nécessitent Node.js 20.19+ ou 22.12+.
Le paquet cœur reste compatible avec Node.js 18 et plus.
Les tests navigateur couvrent Chromium, Firefox et WebKit, avec un contrôle
automatisé d'accessibilité ciblé sur un formulaire représentatif. Ce contrôle
ne remplace pas un audit manuel. `npm run coverage` mesure les modules exécutés
par Node ; son échantillon navigateur est distinct et ne représente pas toute
la suite navigateur.

`npm run build` produit, dans l’ordre, le cœur, le constructeur, le Web
Component, React et Vue, puis les applications Vite React et Vue.

La page de préréglages s’ouvre directement, sans serveur :

- `packages/builder/presets/index.html`

Elle reprend le même navigateur que js-overlay : choix du composant, du
préréglage et du framework (Vanilla, React, Vue), panneaux Builder /
Playground / Code, et options globales avec presets de style.

`packages/core/browser`, `packages/builder/browser` et
`packages/web-component/browser` ne sont pas ignorés. Lorsqu’ils sont présents,
l’exemple vanilla, l’exemple Web Component et les préréglages fonctionnent en
`file://` sans nouveau build.

Le serveur de développement de la démo se lance avec `npm run dev`.
React et Vue restent aussi disponibles comme applications Vite via
`npm run dev:react` et `npm run dev:vue`. Le détail est dans
[`examples/README.md`](examples/README.md).

## Publication npm

Les cinq paquets sont publiés ensemble par GitHub Actions, en commençant par
le cœur. Pour une première publication manuelle :

```bash
npm test
npm publish --workspace=@octolo/js-dynamic-form --access public
npm publish --workspace=@octolo/js-dynamic-form-builder --access public
npm publish --workspace=@octolo/js-dynamic-form-react --access public
npm publish --workspace=@octolo/js-dynamic-form-vue --access public
npm publish --workspace=@octolo/js-dynamic-form-web-component --access public
```

Après avoir poussé le workflow sur GitHub, configurez pour chaque paquet npm
**Settings → Trusted Publisher → GitHub Actions** : organisation `octolo`,
dépôt `js-dynamic-form`, fichier `publish.yml`, avec **Allow npm publish**.
Une nouvelle configuration doit réussir une publication dans les deux jours.
Protégez les tags de publication contre la création non autorisée.

Pour une nouvelle version, donnez la même version aux cinq paquets, mettez à
jour leurs dépendances au cœur et le lockfile, puis committez et poussez les
changements. Créez et poussez ensuite un tag correspondant, par exemple :

```bash
git tag v0.4.0
git push origin v0.4.0
```

La version stable du tag doit correspondre à celle des cinq paquets et ne pas
être déjà publiée. Les autres paquets doivent dépendre du cœur à cette version.

## Intégrations

| Paquet | Rôle |
| --- | --- |
| [`@octolo/js-dynamic-form`](packages/core/README.md) | Rendu, validation, valeurs |
| [`@octolo/js-dynamic-form-builder`](packages/builder/README.md) | Constructeur visuel |
| [`@octolo/js-dynamic-form-web-component`](packages/web-component/README.md) | `<js-dynamic-form>`, `<js-dynamic-field>` |
| [`@octolo/js-dynamic-form-react`](packages/react/README.md) | `DynamicForm`, `DynamicField` |
| [`@octolo/js-dynamic-form-vue`](packages/vue/README.md) | Composant Vue |

React et Vue sont des `peerDependencies`. Ils ne sont pas inclus dans les
fichiers publiés de leurs paquets.
