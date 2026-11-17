# Implémentation light/dark — instructions pour Grok 4.7

## Mission

Implémenter dans tout le projet un mode de couleur :

```ts
type ColorScheme = "auto" | "light" | "dark";
```

Le mode par défaut doit être `auto` et suivre `prefers-color-scheme`. Les modes `light` et `dark` doivent pouvoir être forcés indépendamment de la préférence du système.

Le périmètre comprend :

- les formulaires du package core ;
- les thèmes `default` et `underline` ;
- l'interface et la preview du Form Builder ;
- les intégrations et exemples concernés ;
- les types, la documentation et les tests ;
- les bundles générés par le build existant.

Faire des changements simples, explicites et rétrocompatibles autant que possible. Ne pas ajouter de dépendance.

## Décision d'architecture

Séparer deux concepts :

- **Thème visuel** : `default`, `underline`, ou un futur thème fourni par un consommateur.
- **Mode de couleur** : `auto`, `light`, `dark`.

Les fichiers de thème CSS sont responsables de leurs palettes light et dark. Les fonctions JavaScript de contraste ne doivent pas choisir le mode de couleur.

Les helpers existants conservent les rôles suivants :

- `contrastColor(color)` choisit un texte noir ou blanc sur une couleur hexadécimale explicite.
- `createSemanticPalette(themeColor)` adapte les couleurs success/danger/warning/info à une couleur de fond personnalisée.

Ils servent aux couleurs personnalisées fournies par l'utilisateur, pas à `prefers-color-scheme`.

## Comportement attendu

### Mode automatique

Sans configuration explicite, le formulaire et le Form Builder suivent :

```css
@media (prefers-color-scheme: dark) {
  /* palette sombre du thème actif */
}
```

Le changement de préférence système doit être pris en compte par CSS, sans écouteur `matchMedia` en JavaScript.

### Mode forcé

Matérialiser le mode sur l'élément concerné avec :

```html
<form class="jdf-form" data-jdf-color-scheme="dark">
```

Valeurs valides :

- `auto`
- `light`
- `dark`

Ordre de priorité :

1. `light` ou `dark` explicitement forcé ;
2. préférence système lorsque la valeur est `auto` ou absente ;
3. palette claire comme fallback pour les navigateurs qui ne prennent pas en charge la media query.

Définir également `color-scheme` :

- auto : `color-scheme: light dark`;
- light forcé : `color-scheme: light`;
- dark forcé : `color-scheme: dark`.

Cela doit aligner les contrôles natifs du navigateur avec le mode actif.

## Implémentation du core

### API et rendu

Ajouter dans `packages/core/src/types.ts` :

```ts
export type ColorScheme = "auto" | "light" | "dark";

export interface FormOptions {
  colorScheme?: ColorScheme;
  // options existantes
}
```

Dans `packages/core/src/index.ts`, appliquer `data-jdf-color-scheme` au formulaire rendu. Une option absente équivaut à `auto`.

Valider la valeur à l'exécution ou la normaliser vers `auto`, conformément aux conventions déjà utilisées par le projet. Ne pas introduire de logique JavaScript dépendante de la préférence système.

Exporter le type public depuis les points d'entrée appropriés et mettre à jour les tests de types publics.

### Thèmes CSS

Modifier :

- `packages/core/src/themes/default.css`
- `packages/core/src/themes/underline.css`

Chaque thème doit fournir une palette claire complète et une palette sombre complète avec les mêmes tokens. Le changement de mode ne doit pas modifier la géométrie propre au thème : radius, épaisseur, padding et style de bordure restent spécifiques à `default` ou `underline`.

Traiter au minimum :

- `--jdf-theme-color`
- `--jdf-theme-contrast`
- `--jdf-content-color`
- `--jdf-theme-text`
- `--jdf-theme-background`
- `--jdf-theme-border`
- `--jdf-theme-border-soft`
- `--jdf-theme-focus`
- `--jdf-theme-hover`
- `--jdf-color`
- `--jdf-background`
- `--jdf-muted`
- `--jdf-border-color`
- `--jdf-focus-color`
- `--jdf-hover`
- couleurs success/danger/warning/info ;
- fond, texte et bordure des erreurs ;
- tooltips, tags et états de switch lorsque leurs couleurs ne sont pas personnalisées.

Éviter de dupliquer inutilement les tokens identiques entre les deux thèmes, mais ne pas créer une abstraction complexe. Le résultat doit rester lisible pour un auteur de thème tiers.

### Styles communs

Auditer `packages/core/src/base.css` pour supprimer les hypothèses exclusivement claires dans les fallbacks et les composants.

Points connus :

- fallbacks `#fff` et `#111` ;
- `--jdf-danger-text` et `--jdf-danger-border` ;
- texte de tooltip ;
- état neutre des switches ;
- boutons d'état utilisant un texte blanc fixe.

Les styles communs doivent consommer des tokens. La palette concrète reste sous la responsabilité du thème.

## Couleurs personnalisées et contraste

Une personnalisation explicite doit conserver la priorité sur la palette automatique.

Lorsqu'une couleur de fond personnalisée est fournie :

1. appliquer `--jdf-theme-color` ;
2. calculer `--jdf-theme-contrast` avec `contrastColor()` ;
3. appliquer `createSemanticPalette()` à partir de cette couleur ;
4. conserver un contraste lisible pour les tooltips et tags personnalisés.

Ne pas appeler ces helpers uniquement parce que le système est en mode sombre. Les palettes normales light/dark doivent venir du CSS.

## Form Builder

Modifier principalement :

- `packages/builder/src/types.ts`
- `packages/builder/src/index.ts`
- `packages/builder/src/theme-bar.ts`
- `packages/builder/src/preview.ts`
- `packages/builder/src/style.css`
- `packages/builder/presets/index.css`

### API

Ajouter `colorScheme?: ColorScheme` aux options du builder et transmettre cette valeur à la preview via les `FormOptions` communs.

Ajouter à la barre de thème un choix clair :

- Automatique
- Clair
- Sombre

Prévoir un callback et un événement cohérents avec les événements de thème existants si le builder expose déjà les autres changements à l'application hôte.

### Ne pas neutraliser le mode automatique

Actuellement, le builder transforme les valeurs par défaut en couleurs explicites :

- `themeColor` devient `#ffffff`;
- `themeTextColor` devient `#000000`;
- ces valeurs et la palette sémantique sont écrites en styles inline sur la preview.

Ces styles inline empêcheraient les règles CSS dark de s'appliquer. Distinguer :

- option non fournie : laisser le thème CSS choisir les couleurs ;
- option fournie ou couleur changée par l'utilisateur : appliquer les variables inline et les outils de contraste.

Le type interne peut conserver des valeurs affichables pour les champs couleur, mais il doit aussi savoir si la personnalisation est réellement active. Choisir la solution la plus simple et explicite, par exemple des indicateurs booléens internes.

### Interface du builder

Remplacer les couleurs codées en dur de `packages/builder/src/style.css` et `packages/builder/presets/index.css` par des variables `--jdfb-*`.

Définir une palette claire, une palette sombre automatique et les variantes forcées selon la même priorité que le core. Couvrir au minimum :

- fond de page et surfaces ;
- texte principal et secondaire ;
- bordures ;
- items et contrôles ;
- zones de preview ;
- états de drag and drop ;
- erreurs et overlays.

Le mode du chrome du builder et celui de sa preview doivent être cohérents.

## Web Component, React et Vue

Vérifier comment `FormOptions` est transmis dans :

- `packages/web-component/src/`
- `packages/react/src/`
- `packages/vue/src/`

Réutiliser l'option commune sans créer d'API parallèle.

Pour le Web Component, exposer un attribut `color-scheme` seulement si ses autres options simples sont déjà reflétées en attributs. Sinon, documenter le mécanisme cohérent avec son API actuelle.

Les wrappers React et Vue ne doivent nécessiter une modification que si leurs types ou leur transmission d'options bloquent la nouvelle propriété.

Le chargement des fichiers CSS reste sous la responsabilité de l'application hôte.

## Exemples et documentation

Mettre à jour la documentation du core et du builder afin d'expliquer :

- la différence entre thème visuel et mode de couleur ;
- le mode `auto` par défaut ;
- la manière de forcer `light` ou `dark` ;
- le rôle des variables CSS ;
- le rôle limité de `contrastColor()` et `createSemanticPalette()` ;
- le comportement d'une couleur personnalisée.

Mettre à jour les exemples vanilla, React, Vue et Web Component concernés. Ajouter un sélecteur `auto/light/dark` dans au moins un exemple complet.

Ne pas copier la logique de palette dans chaque exemple.

## Tests

Étendre ou ajouter les tests autour de :

- `test/themes.test.js`
- `test/theme-matrix.test.js`
- `test/form.test.js`
- tests du builder ;
- tests du Web Component si son API change ;
- tests de types et d'exports publics.

### Matrice minimale

Pour les thèmes `default` et `underline`, vérifier :

1. préférence système claire + mode auto ;
2. préférence système sombre + mode auto ;
3. préférence système claire + dark forcé ;
4. préférence système sombre + light forcé.

Vérifier au minimum les styles calculés suivants :

- fond et texte d'un contrôle ;
- texte général du formulaire ;
- bordure et focus ;
- erreur et état invalide ;
- tooltip ;
- couleurs sémantiques ;
- propriété `color-scheme`.

Vérifier aussi :

- une couleur personnalisée continue de gagner sur la palette du thème ;
- le builder n'écrit pas les anciennes couleurs claires en inline par défaut ;
- le builder applique bien les couleurs inline après une personnalisation explicite ;
- changer la préférence système met à jour le mode auto sans recréer le formulaire.

Le helper navigateur dans `test/browser.js` utilise déjà le Chrome DevTools Protocol. L'étendre si nécessaire avec `Emulation.setEmulatedMedia` afin de tester `prefers-color-scheme` de manière déterministe.

Ne pas remplacer les tests précis existants par des assertions trop larges. Mettre à jour les valeurs figées uniquement lorsqu'elles changent légitimement entre les palettes.

## Build et artefacts générés

Modifier les fichiers source, pas directement les bundles.

Après l'implémentation :

```sh
npm run build
npm run typecheck
npm run lint
npm test
```

Le build doit régénérer les fichiers `dist/` et `browser/`. Vérifier les tests de fraîcheur des bundles.

Les feuilles CSS sous `packages/core/src/` sont publiées directement et ne sont pas générées par le build.

## Contraintes

- Ne pas ajouter de dépendance.
- Ne pas créer ou modifier de migration.
- Ne pas dupliquer le calcul de contraste dans le CSS et le JavaScript.
- Ne pas utiliser JavaScript pour surveiller `prefers-color-scheme`.
- Ne pas casser la sélection des thèmes `default` et `underline`.
- Ne pas modifier manuellement les bundles générés.
- Utiliser peu de commentaires et seulement pour expliquer une décision non évidente.
- Garder les changements ciblés et maintenables.

## Critères d'acceptation

- `auto` est le comportement par défaut et suit réellement le système.
- `light` et `dark` remplacent toujours la préférence système.
- Les thèmes `default` et `underline` sont lisibles dans les deux modes.
- Les contrôles natifs utilisent le bon `color-scheme`.
- Les couleurs personnalisées gardent un contraste correct.
- Le Form Builder et sa preview sont cohérents avec le mode choisi.
- Aucun style inline clair par défaut ne bloque le mode automatique.
- Les intégrations existantes restent compatibles.
- Build, typecheck, lint et tests passent.
