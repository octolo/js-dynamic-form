# Revue technique pour Grok 4.7

## Contexte

Projet : `js-dynamic-form`

Objectif : analyser et corriger progressivement les thèmes, le code JavaScript/TypeScript, la complexité, le code mort et les redondances, sans modifier les contrats publics inutilement.

Contraintes :

- centraliser les widgets dans `packages/core` ;
- garder les wrappers React, Vue et web-component légers ;
- ne pas modifier manuellement `dist/`, `browser/`, `node_modules/` ou les distributions des exemples ;
- régénérer les bundles avec `scripts/build-browser.js` ;
- privilégier les changements petits, explicites et maintenables ;
- éviter les abstractions spéculatives et les nouvelles dépendances ;
- ne pas créer de workflow de publication ;
- ne pas publier de paquet ;
- ne pas créer de commit.

## État vérifié

- TypeScript strict : OK.
- Tests : 70 réussis, 0 échec.
- Biome : 7 avertissements `noUnusedImports`, aucune erreur.
- Test navigateur disponible avec Chrome.

Commandes de vérification :

```sh
./node_modules/.bin/biome lint .
./node_modules/.bin/tsc -p tsconfig.typecheck.json --noEmit
npm test
```

## 1. Défaut élevé : reset des champs avancés

### Emplacements

- `packages/core/src/extra-fields.ts:50-93`
- `packages/core/src/extra-fields.ts:284-305`
- `packages/core/src/index.ts:794-805`
- `packages/core/src/values.ts:70-110`

### Problème confirmé

Après modification puis `form.reset()` :

- un champ `currency` retrouve sa valeur affichée initiale ;
- son `dataset.canonical` conserve la valeur modifiée ;
- `readForm()` renvoie donc une valeur différente de celle affichée ;
- un `date-range` retrouve ses dates initiales, mais conserve son ancienne `customValidity` et ses anciennes bornes dynamiques.

Reproduction observée :

```json
{
  "before": {
    "amount": "56.78",
    "stay": {
      "start": "2026-01-01",
      "end": "2025-01-01"
    }
  },
  "after": {
    "amountDisplayed": "12.34",
    "amountReturned": "56.78",
    "stay": {
      "start": "2026-01-01",
      "end": "2026-01-02"
    },
    "dateRangeValid": false
  }
}
```

### Correction attendue

- resynchroniser les valeurs dérivées après le reset natif ;
- recalculer la valeur canonique des champs formatés ;
- recalculer le JSON, les bornes et la validité du `date-range` ;
- conserver la valeur native comme source de vérité ;
- ajouter un test navigateur dédié dans `test/lifecycle.test.js` ou `test/advanced-fields.test.js`.

## 2. Défaut élevé : contrat incorrect de `WidgetContext.field`

### Emplacements

- `packages/core/src/types.ts:75-80`
- `packages/core/src/index.ts:923-943`

### Problème

Le type public annonce :

```ts
interface WidgetContext {
  field: FieldConfig;
}
```

Au montage, tous les widgets reçoivent cependant :

```ts
{
  type: "field",
  name: host.dataset.field ?? "",
  inputType: "text"
}
```

Un widget personnalisé peut donc recevoir un `inputType`, une apparence et des options incorrects tout en respectant les types publics.

### Correction attendue

Choisir un contrat unique :

1. fournir le vrai `FieldConfig` au montage ; ou
2. réduire explicitement le type public et documenter que la configuration de montage doit être sérialisée dans le DOM.

La première solution est préférable si elle reste simple et compatible avec les repeaters.

Ajouter un test avec un widget personnalisé qui lit `context.field`.

## 3. Conflit CSS sur le padding des `<select>`

### Emplacements

- `packages/core/src/base.css:1495-1511`
- `packages/core/src/themes/default.css:81-89`
- `packages/core/src/themes/underline.css:79-89`

### Problème confirmé

La règle partagée :

```css
.jdf-form [data-field] select:not([multiple]) {
  height: var(--jdf-control-height);
  padding-block: 0;
}
```

a une spécificité supérieure au `padding` défini dans les thèmes.

Mesure en thème default :

- `<select>` : `padding-top: 0px`, `padding-bottom: 0px` ;
- `<input type="text">` : `padding-top: 8px`, `padding-bottom: 8px`.

### Correction attendue

- conserver la hauteur commune ;
- laisser chaque thème contrôler son padding ;
- ajouter une assertion de style calculé pour les selects simples.

## 4. Timer autocomplete non annulé

### Emplacement

- `packages/core/src/extra-fields.ts:253-274`

### Problème

Le timer de `blur` de 120 ms reste actif après `destroyForm()` ou après la suppression d’une ligne répétable.

### Correction attendue

- stocker l’identifiant du timer ;
- annuler le timer dans le cleanup retourné par `mountAutocomplete` ;
- vérifier qu’aucune notification n’est émise après destruction.

## 5. Lint et code mort

### État

Biome signale 7 groupes d’imports inutilisés, mais retourne un code de succès.

Fichiers concernés :

- `packages/core/src/index.ts`
  - types réimportés uniquement pour être réexportés ;
  - `builtInWidgets` ;
  - `mustElement` ;
  - `FormControl` ;
  - `MessageKey`.
- `packages/builder/src/index.ts`
  - `FormOptions` ;
  - `EditableOption`.
- `scripts/coverage-report.js`
  - `readFile`.

Autres éléments :

- `packages/core/src/address-providers.ts:10` réexporte `pathValue` sans consommateur identifié ;
- `test/builder-edit.test.js:43` contient un `find(...)` dont le résultat est ignoré.

### Correction attendue

- supprimer les imports et expressions réellement inutiles ;
- éviter de supprimer un export public sans vérifier le contrat du paquet ;
- promouvoir `noUnusedImports` au niveau `error` dans `biome.json` ;
- conserver `npm run lint` bloquant en CI.

## 6. Périmètre incomplet des contrôles

### Emplacements

- `biome.json:4-13`
- `tsconfig.typecheck.json:10-18`
- `examples/react/tsconfig.json`
- `examples/vue/`

### Problème

- les exemples sont absents du lint racine ;
- les scripts et exemples sont absents du typecheck racine ;
- l’exemple Vue n’a pas de contrôle TypeScript dédié ;
- les nouveaux contrats `AutocompleteField`, `OtpField` et `FormattedTextField` sont peu exercés dans `test/public-types.ts`.

### Correction attendue

- inclure les sources pertinentes des exemples dans la chaîne qualité ;
- ajouter des tests positifs et négatifs pour les types avancés ;
- éviter d’imposer TypeScript aux fichiers JavaScript sans bénéfice concret.

## 7. Artefacts d’exemples orphelins

Fichiers :

- `examples/react/browser.js` : environ 1,30 Mo et 25 236 lignes ;
- `examples/vue/browser.js` : environ 327 Ko et 9 720 lignes.

Ces fichiers ne sont référencés par aucun HTML ou source des exemples actuels.

### Correction attendue

Vérifier leur absence d’usage externe, puis les supprimer. Les builds Vite utilisent `examples/react/dist/` et `examples/vue/dist/`.

## 8. Complexité des modules

### Modules concernés

- `packages/core/src/index.ts` : 1 013 lignes ;
- `packages/builder/src/index.ts` : 1 587 lignes ;
- `packages/builder/src/model.ts` : 569 lignes.

### Responsabilités actuellement regroupées

`packages/core/src/index.ts` :

- templates HTML ;
- rendu des champs ;
- tooltips ;
- événements du formulaire ;
- lifecycle des widgets ;
- API publique.

`packages/builder/src/index.ts` :

- éditeur ;
- drag and drop ;
- preview ;
- thèmes ;
- erreurs simulées ;
- lifecycle global du builder.

### Refactorisation recommandée

Procéder sans changer l’API :

- `render-html.ts` ;
- `form-events.ts` ;
- `tooltips.ts` ;
- `widget-hosts.ts` si cela supprime proprement le couplage avec `repeatable.ts` ;
- `editor-dialog.ts` ;
- `preview.ts` ;
- `drag-drop.ts` ;
- `theme-bar.ts`.

Effectuer ces extractions après les corrections fonctionnelles et par petits lots testables.

## 9. Couplage des widgets répétables

### Emplacements

- `packages/core/src/repeatable.ts:6-19`
- `packages/core/src/repeatable.ts:105-162`
- `packages/core/src/index.ts:1010-1013`

### Problème

`repeatable.ts` dépend d’un état global initialisé par `bindWidgetHosts()` à la fin de `index.ts`.

Cela évite un cycle direct, mais crée une dépendance implicite à l’ordre d’initialisation.

### Correction recommandée

Lors du découpage du core, déplacer le montage et le démontage des widgets dans un module indépendant importable par `index.ts` et `repeatable.ts`, sans état global mutable.

Ne pas introduire cette refactorisation si elle recrée un cycle de modules.

## 10. Duplication entre les thèmes

### Fichiers

- `packages/core/src/themes/default.css`
- `packages/core/src/themes/underline.css`
- `packages/core/src/base.css`

### Éléments mutualisables

- tokens sémantiques identiques : success, danger, warning, info ;
- règles structurelles OTP ;
- règles de masquage visuel des contrôles canoniques ;
- parties identiques des resets de `.jdf-control-frame` ;
- dimensions et espacements sans lien avec l’apparence du thème.

### Éléments à garder dans chaque thème

- bordures ;
- radius ;
- focus ;
- fonds ;
- apparence des états invalides ;
- spécificités visuelles du thème underline.

### Divergences à décider

Les états invalides de select-api, tags et radios répétables utilisent un fond coloré dans le thème default, tandis que le thème underline privilégie la couleur de bordure.

Cette différence peut être intentionnelle. Elle doit être documentée et protégée par des tests, plutôt que normalisée automatiquement.

## 11. Abstractions à éviter

Ne pas créer un tronc commun uniquement pour :

- les petits helpers locaux `readOwn` ;
- les fonctions `fieldText` dont les signatures et responsabilités diffèrent ;
- le pont événementiel React/Vue/web-component.

Les wrappers sont actuellement légers et délèguent correctement les widgets au core. Une abstraction inter-framework supplémentaire apporterait peu de valeur.

## Plan d’exécution complet

Le travail doit être réalisé dans l’ordre suivant. Chaque lot doit rester autonome, conserver une suite verte et éviter de mélanger correction fonctionnelle et déplacement mécanique.

### Lot 0 — Établir la référence

#### But

Disposer d’un état vérifiable avant toute modification.

#### Actions

1. Exécuter les commandes de contrôle.
2. Conserver le résultat de référence : 70 tests réussis.
3. Vérifier que les bundles générés sont synchronisés avec les sources.
4. Ne pas utiliser la couverture Node comme seuil bloquant.

#### Commandes

```sh
./node_modules/.bin/biome lint .
./node_modules/.bin/tsc -p tsconfig.typecheck.json --noEmit
npm test
```

#### Critère de sortie

La branche de travail commence avec build, typecheck et tests verts.

### Lot 1 — Corriger le reset des champs avancés

#### Fichiers

- `packages/core/src/extra-fields.ts`
- `packages/core/src/index.ts`
- `test/advanced-fields.test.js`
- éventuellement `test/lifecycle.test.js`

#### Actions

1. Ajouter un traitement de reset dans `mountFormat`.
2. Après le reset natif, appeler `paint(null)` pour reconstruire `dataset.canonical` depuis `input.value`.
3. Ajouter un traitement de reset dans `mountDateRange`.
4. Après le reset natif, appeler `commitDateRange` sans notifier de changement.
5. Recalculer :
   - le JSON du contrôle canonique ;
   - `start.max` ;
   - `end.min` ;
   - `customValidity`.
6. Utiliser `setTimeout(..., 0)` ou `queueMicrotask` uniquement si le navigateur n’a pas encore restauré les valeurs natives au moment de l’événement `reset`.
7. Retirer les écouteurs de reset dans les fonctions de cleanup.
8. Vérifier OTP et autocomplete :
   - les contrôles natifs et visuels doivent revenir à leur valeur initiale ;
   - la liste autocomplete doit être fermée ;
   - aucun événement `change` artificiel ne doit être émis pendant le reset.

#### Tests à ajouter

Créer un test navigateur qui :

1. rend un champ currency initialisé ;
2. le modifie ;
3. rend un date-range initialement valide ;
4. le rend invalide ;
5. appelle `form.reset()` ;
6. attend la fin du cycle de reset ;
7. vérifie que valeur affichée et `readForm()` correspondent ;
8. vérifie que `validateForm()` correspond aux dates restaurées ;
9. vérifie que les bornes dynamiques correspondent aux dates restaurées ;
10. détruit le formulaire et vérifie qu’aucun callback retardé ne s’exécute.

#### Critère de sortie

`form.reset()` produit le même état dans le DOM visible, les contrôles canoniques, `readForm()` et `validateForm()`.

### Lot 2 — Corriger le contrat `WidgetContext.field`

#### Fichiers

- `packages/core/src/types.ts`
- `packages/core/src/index.ts`, puis le futur `render-html.ts`
- `packages/core/src/validation.ts`
- le futur `packages/core/src/widget-hosts.ts`
- `test/widgets.test.js`
- `test/public-types.ts`

#### Solution recommandée

Fournir le vrai `FieldConfig` sans sérialiser toute la configuration en JSON dans le DOM.

#### Conception

1. Introduire un contexte interne de rendu :

```ts
interface RenderSession {
  widgetFields: FieldConfig[];
}
```

2. Lorsqu’un champ utilise un widget :
   - ajouter son `FieldConfig` à `widgetFields` ;
   - écrire un index stable dans le host, par exemple `data-widget-field="3"`.
3. Faire produire au rendu interne :

```ts
interface RenderedForm {
  html: string;
  widgetFields: FieldConfig[];
}
```

4. Garder `formHTML()` compatible :
   - il retourne uniquement `rendered.html` ;
   - aucune nouvelle API publique n’est nécessaire.
5. Faire utiliser le rendu enrichi par `renderForm()`.
6. Stocker `widgetFields` dans le `FormState`.
7. Dans `mountWidgets`, résoudre `context.field` avec l’index `data-widget-field`.
8. Les clones de templates repeatable/repeater conservent cet index et réutilisent la même configuration immuable.
9. Lever une erreur explicite si un host déclare un index absent.
10. Supprimer le stub forcé avec `inputType: "text"`.

#### Points de vigilance

- ne pas utiliser uniquement le nom du champ : plusieurs champs imbriqués peuvent partager un nom ;
- ne pas utiliser `JSON.stringify(field)` : les extensions et widgets personnalisés peuvent contenir des valeurs non sérialisables ;
- ne pas muter le `FieldConfig` reçu ;
- ne pas élargir la surface des exports runtime ;
- conserver le fonctionnement des widgets dans les templates clonés.

#### Tests à ajouter

1. Widget personnalisé sur un champ avec options et apparence.
2. Dans `mount`, vérifier les propriétés reçues dans `context.field`.
3. Même test dans un repeatable cloné.
4. Vérifier que deux widgets différents reçoivent leur propre configuration.
5. Vérifier le cleanup après suppression d’une ligne.

#### Alternative acceptable

Si cette solution augmente fortement la complexité, réduire officiellement `WidgetContext.field` à un type minimal reflétant le runtime. Cette alternative constitue une modification de contrat public et doit être documentée.

#### Critère de sortie

Le type public et la valeur runtime de `WidgetContext.field` décrivent la même chose.

### Lot 3 — Corriger le timer autocomplete

#### Fichier

- `packages/core/src/extra-fields.ts`

#### Actions

1. Stocker l’identifiant du timer de blur dans la portée de `mountAutocomplete`.
2. Annuler le timer précédent avant d’en programmer un nouveau.
3. Appeler `clearTimeout` dans le cleanup.
4. Empêcher le callback d’appeler `notifyChange()` après démontage.
5. Fermer proprement la liste au reset.

#### Tests

1. Déclencher `blur`.
2. Appeler immédiatement `destroyForm()`.
3. Attendre plus de 120 ms.
4. Vérifier l’absence d’erreur et de notification.
5. Refaire le test après suppression d’un item repeatable.

#### Critère de sortie

Aucun timer d’un widget détruit ne peut modifier le DOM ou notifier le formulaire.

### Lot 4 — Corriger le conflit CSS des selects

#### Fichiers

- `packages/core/src/base.css`
- `packages/core/src/themes/default.css`
- `packages/core/src/themes/underline.css`
- `test/themes.test.js`
- `test/theme-matrix.test.js`

#### Actions

1. Conserver `height: var(--jdf-control-height)` dans la règle partagée.
2. Retirer `padding-block: 0` du sélecteur `select:not([multiple])`.
3. Laisser chaque thème appliquer `--jdf-padding-block`.
4. Vérifier les tailles `small`, normale et `large`.
5. Vérifier les selects dans une row, un control-frame et un repeatable.

#### Tests

- comparer `paddingTop` et `paddingBottom` d’un select simple et d’un input texte ;
- vérifier la hauteur calculée ;
- exécuter les assertions dans les deux thèmes et les trois tailles.

#### Critère de sortie

Le select conserve la hauteur commune et le padding défini par le thème.

### Lot 5 — Nettoyer le code mort et renforcer Biome

#### Fichiers

- `packages/core/src/index.ts`
- `packages/builder/src/index.ts`
- `scripts/coverage-report.js`
- `packages/core/src/address-providers.ts`
- `test/builder-edit.test.js`
- `biome.json`

#### Actions

1. Retirer les imports signalés par Biome.
2. Pour les types réexportés depuis `core/index.ts`, utiliser directement :

```ts
export type { ... } from "./types.ts";
```

3. Supprimer l’expression `find(...)` sans effet du test ou la transformer en assertion utile.
4. Vérifier si `pathValue` est un contrat interne attendu avant de retirer son ré-export.
5. Configurer `noUnusedImports` en erreur.
6. Conserver `noUnusedVariables` en erreur.
7. Ne pas activer en masse des règles stylistiques sans rapport avec les défauts observés.

#### Tests

```sh
./node_modules/.bin/biome lint .
```

La sortie doit contenir zéro warning et zéro erreur.

#### Critère de sortie

Le lint échoue lorsqu’un import inutilisé est introduit.

### Lot 6 — Étendre raisonnablement la chaîne qualité

#### Fichiers

- `biome.json`
- `tsconfig.typecheck.json`
- `examples/react/tsconfig.json`
- configuration de l’exemple Vue
- `test/public-types.ts`
- `.github/workflows/ci.yml` seulement si les scripts existants ne suffisent pas

#### Actions

1. Inclure les sources React et Vue des exemples dans le lint.
2. Garder les `dist/` et bundles générés exclus.
3. Exécuter le typecheck React existant depuis le script racine.
4. Pour Vue :
   - choisir un contrôle adapté aux `.vue` ;
   - éviter d’ajouter une dépendance uniquement pour satisfaire une préférence ;
   - si `vue-tsc` est nécessaire, justifier explicitement cette dépendance.
5. Ajouter dans `test/public-types.ts` :
   - un `AutocompleteField` valide ;
   - un `OtpField` valide ;
   - quatre `FormattedTextField` valides ;
   - les erreurs attendues pour format/apparence sur des types incompatibles.
6. Conserver le test de package installé et les tests des exports.

#### Critère de sortie

Les sources maintenues des exemples sont contrôlées et les nouveaux contrats publics sont exercés.

### Lot 7 — Supprimer les artefacts orphelins

#### Fichiers

- `examples/react/browser.js`
- `examples/vue/browser.js`
- scripts et documentation susceptibles de les mentionner

#### Actions

1. Rechercher toutes les références aux deux fichiers.
2. Vérifier que les exemples utilisent Vite et leurs répertoires `dist/`.
3. Vérifier qu’aucun test, script ou documentation ne dépend de ces bundles.
4. Supprimer les deux fichiers.
5. Construire les exemples.
6. Lancer le test `examples mount, edit and submit`.

#### Critère de sortie

Les exemples fonctionnent sans ces 1,63 Mo d’artefacts non référencés.

### Lot 8 — Mutualiser les thèmes sans effacer leurs différences

#### Fichiers

- `packages/core/src/base.css`
- `packages/core/src/themes/default.css`
- `packages/core/src/themes/underline.css`
- tests des thèmes

#### Déplacement recommandé vers `base.css`

1. Tokens sémantiques strictement identiques :
   - `--jdf-success` ;
   - `--jdf-danger` ;
   - `--jdf-warning` ;
   - `--jdf-info`.
2. Règles structurelles identiques des OTP.
3. Masquage visuel des contrôles canoniques OTP et date-range, à condition que la spécificité reste suffisante après chargement des thèmes.
4. Dimensions et disposition sans dépendance visuelle au thème.
5. Partie commune des resets de descendants de `.jdf-control-frame`.

#### À conserver dans les thèmes

- largeur et couleur des bordures ;
- radius ;
- modèle de focus ;
- background ;
- apparence invalide ;
- style des boutons fichier ;
- spécificités des rows underline.

#### Méthode

1. Déplacer un seul groupe de règles à la fois.
2. Comparer les styles calculés avant et après pour les deux thèmes.
3. Ne pas utiliser `!important`.
4. Éviter `:where()` si son changement de spécificité modifie la cascade existante.
5. Documenter explicitement les divergences invalides intentionnelles.

#### Tests à compléter

- select simple ;
- file input et dropzone ;
- select-api invalide ;
- tags invalides ;
- radio repeatable invalide ;
- control-frame invalide ;
- OTP et date-range ;
- focus dans chaque thème.

#### Critère de sortie

Chaque règle commune n’existe qu’une fois et les différences visuelles entre thèmes restent intentionnelles.

## Déconcentration détaillée de `packages/core/src/index.ts`

Cette extraction doit être mécanique. Aucun comportement ne doit changer dans le même lot.

### Graphe cible

```text
index.ts
├── render-html.ts
│   ├── tooltips.ts
│   ├── widgets.ts
│   ├── config.ts
│   ├── html.ts
│   ├── text.ts
│   └── types.ts
├── form-events.ts
│   ├── tooltips.ts
│   ├── repeatable.ts
│   ├── select-api.ts
│   └── validation.ts
├── widget-hosts.ts
│   ├── dom.ts
│   ├── validation.ts
│   └── types.ts
├── repeatable.ts
│   └── widget-hosts.ts
├── values.ts
└── validation.ts
```

Règle : aucun module extrait ne doit importer `index.ts`.

### Étape Core A — Extraire `tooltips.ts`

Déplacer :

- `tooltipControl` ;
- `tooltipDelay` ;
- `tooltipTextColor` ;
- `syncTooltipText` ;
- `tooltipVars` ;
- `withTooltip` ;
- `readTooltip` ;
- `labelledText` ;
- `shownLabel` ;
- `closeTooltips` ;
- `syncTooltipDismiss` ;
- `onTooltipDismiss` ;
- les états `tooltipSerial` et `tooltipDismissBound`.

Exporter uniquement les fonctions utilisées par le rendu et le lifecycle :

- `labelledText` ;
- `shownLabel` ;
- `syncTooltipText` ;
- `closeTooltips` ;
- `syncTooltipDismiss`.

Dépendances autorisées :

- `colors.ts` ;
- `html.ts` ;
- `text.ts`.

Tests à exécuter :

- `test/tooltip.test.js` ;
- tests de rendu HTML ;
- suite complète.

### Étape Core B — Extraire `render-html.ts`

Déplacer les types internes :

- `WideContext` ;
- `WideTemplate` ;
- `WideTemplates` ;
- `ControlMarkup` ;
- `FieldRendering`.

Déplacer les fonctions de rendu :

- `isTemplate` ;
- `pickTemplate` ;
- `renderNodes` ;
- `separatorClass` ;
- `renderSeparator` ;
- `renderRow` ;
- `renderBlock` ;
- `renderFieldset` ;
- `renderNode` ;
- `localTemplates` ;
- `resolveControlTemplate` ;
- `resolveFieldTemplate` ;
- `cssText` ;
- `elementAttributes` ;
- `widgetHost` ;
- `isActionInput` ;
- templates `builtInInput`, `builtInField`, `builtInRow`, `builtInTemplates` ;
- helpers checkbox et services ;
- `renderField` ;
- `inputAttributes` ;
- `selectOptions` ;
- `controlMarkup` ;
- `createFieldRendering` ;
- `renderSingleField` ;
- `renderRepeater` ;
- `messageAttributes` ;
- `formHTML`.

API du module :

```ts
export function formHTML(config?: FormConfig, options?: FormOptions): string;
export function renderFormMarkup(config: FormConfig, options: FormOptions): RenderedForm;
```

`renderFormMarkup` sert au vrai `FieldConfig` des widgets. `formHTML` garde le contrat public actuel.

Dépendances autorisées :

- `config.ts` ;
- `html.ts` ;
- `text.ts` ;
- `tooltips.ts` ;
- `types.ts` ;
- `widgets.ts`.

Interdictions :

- pas d’accès à `formStates` ;
- pas d’écouteur DOM ;
- pas d’import de `repeatable.ts` ;
- pas d’import de `index.ts`.

Tests à exécuter :

- tests `formHTML` ;
- tests des exports ;
- tests des packages ;
- test de fraîcheur des bundles.

### Étape Core C — Extraire `widget-hosts.ts`

Déplacer :

- `widgetHosts` ;
- `releaseWidget` ;
- `releaseWidgets` ;
- `mountWidgets`.

Remplacer le mécanisme :

- supprimer `WidgetHostHooks` ;
- supprimer `widgetHostHooks` ;
- supprimer `bindWidgetHosts` ;
- supprimer l’appel final `bindWidgetHosts(...)` dans `index.ts`.

Exports internes :

```ts
export function mountWidgets(
  form: HTMLFormElement,
  root?: ParentNode
): void;

export function releaseWidgets(
  form: HTMLFormElement,
  root?: ParentNode
): void;
```

`repeatable.ts` importe directement ces fonctions.

Dépendances autorisées :

- `dom.ts` ;
- `types.ts` ;
- `validation.ts`.

Vérification du graphe :

- `validation.ts` ne doit pas importer `repeatable.ts` ;
- `widgets.ts` ne doit pas importer `widget-hosts.ts` ;
- `widget-hosts.ts` ne doit pas importer `index.ts`.

Tests à exécuter :

- ajout et suppression repeatable ;
- ajout et suppression repeater ;
- widgets personnalisés ;
- destruction du formulaire ;
- test de fraîcheur des bundles.

### Étape Core D — Extraire `form-events.ts`

Déplacer :

- `onFormSubmit` ;
- `onFormEdit` ;
- `onFormReset` ;
- `onRenderedClick` ;
- `tagSearchWidget` ;
- `onFormKeydown` ;
- `onFormClick`.

Créer une API interne symétrique :

```ts
export function bindFormEvents(form: HTMLFormElement): () => void;
```

Cette fonction :

1. ajoute tous les listeners du core ;
2. retourne un cleanup qui retire exactement les mêmes listeners ;
3. ne monte aucun widget ;
4. ne détruit pas le formulaire.

Dépendances autorisées :

- `repeatable.ts` ;
- `select-api.ts` ;
- `tooltips.ts` ;
- `validation.ts`.

Le cleanup retourné peut être stocké dans `FormState`, ou appelé par `destroyForm`.

Tests à exécuter :

- submit valide et invalide ;
- clavier tags ;
- boutons repeatable/repeater ;
- password reveal ;
- tooltips ;
- reset.

### Étape Core E — Réduire `index.ts` à l’API et au lifecycle

À conserver :

- les exports publics runtime ;
- les exports publics de types ;
- `renderForm` ;
- `destroyForm` ;
- `readForm`.

Responsabilité finale de `renderForm` :

1. détruire un formulaire géré existant ;
2. obtenir le markup depuis `renderFormMarkup` ;
3. insérer le HTML ;
4. initialiser le `FormState` ;
5. enregistrer les vrais `FieldConfig` des widgets ;
6. binder les événements ;
7. nommer les champs ;
8. initialiser repeatables et repeaters ;
9. monter select-api et widgets ;
10. synchroniser les tooltips ;
11. retourner le formulaire.

Responsabilité finale de `destroyForm` :

1. fermer les tooltips ;
2. exécuter le cleanup des événements ;
3. libérer select-api ;
4. libérer les widgets ;
5. supprimer le `FormState` ;
6. détacher le formulaire ;
7. synchroniser le listener global des tooltips.

Objectif indicatif : réduire `index.ts` à environ 150–250 lignes, exports compris.

### Critères de sortie du core

- aucun changement de la liste des exports runtime ;
- déclarations TypeScript compatibles ;
- aucun cycle de modules ;
- test de fraîcheur des bundles vert ;
- repeaters et repeatables montent toujours les widgets ;
- `destroyForm()` reste idempotent ;
- `formHTML()` garde exactement sa signature.

## Déconcentration détaillée de `packages/builder/src/index.ts`

Le builder doit garder `model.ts` comme couche de transformation des données. Les modules UI importent `model.ts` et `types.ts`, jamais l’inverse.

### Graphe cible

```text
index.ts
├── builder-view.ts
├── editor.ts
├── drag-drop.ts
├── preview.ts
├── builder-controls.ts
├── theme-bar.ts
├── model.ts
└── types.ts
```

Règles :

- aucun module extrait ne doit importer `index.ts` ;
- `model.ts` ne doit importer aucun module UI ;
- `types.ts` reste sans effet de bord ;
- les callbacks `render`, `change` et `BuilderApi` sont injectés plutôt que stockés globalement.

### Étape Builder A — Extraire `builder-view.ts`

Déplacer les helpers DOM et le rendu de l’arbre :

- `queryElement` ;
- `clicked` ;
- `formControl` si plusieurs modules en ont besoin ;
- `textInput` ;
- `checked` ;
- `checkboxInput` ;
- `styleText` ;
- `tooltipInputs` ;
- `presentationInputs` ;
- `actionIcon` ;
- `nodeActions` ;
- `nestedActions` ;
- `fieldTypeLabel` ;
- `renderFieldNode` ;
- `renderSeparatorNode` ;
- `componentHeading` ;
- `renderRowNode` ;
- `renderBlockNode` ;
- `renderRepeaterNode` ;
- `renderStructureNode` ;
- `structureViews` ;
- `listClass` ;
- `renderList` ;
- `renderRoot` ;
- `structureHeading` ;
- `builderShell`.

API interne :

```ts
export function renderRoot(config: EditableConfig): string;
export function builderShell(options: FormBuilderOptions, name: string): string;
export function queryElement(root: ParentNode, selector: string): HTMLElement;
```

Dépendances autorisées :

- `model.ts` pour les helpers purement nécessaires ;
- `types.ts` ;
- `js-dynamic-form` pour `escapeHtml` seulement.

### Étape Builder B — Extraire `editor.ts`

Déplacer :

- `typeSelect` ;
- tous les générateurs `*FieldForm` ;
- `commonFieldInputs` ;
- `advancedTextForm` ;
- `dateRangeParts` ;
- `optionLines` ;
- `jsonEditor` ;
- `typeForms` ;
- `renderTypeOptions` ;
- `updateRepeatableOptions` ;
- `editorTitle` ;
- `openSeparatorEditor` ;
- `openRowEditor` ;
- `openBlockEditor` ;
- `openFieldEditor` ;
- `repeaterEditor` ;
- `openFormEditor` ;
- `openRootEditor` ;
- `openEditor` ;
- `submitEditor` ;
- `createField` ;
- `createRepeater` ;
- `createSeparator` ;
- `createRow` ;
- `createBlock` ;
- `addEmptyNode` ;
- `removeClickedNode` ;
- `onBuilderClick`.

API interne :

```ts
export function bindEditor(
  view: BuilderView,
  session: EditSession,
  api: BuilderApi
): () => void;
```

Le module reçoit les callbacks nécessaires. Il ne doit pas appeler directement `createFormBuilder`.

Tests à exécuter :

- ajout ;
- édition ;
- suppression ;
- sérialisation des champs avancés ;
- validation des configurations address, tags, OTP, format et date-range.

### Étape Builder C — Extraire `drag-drop.ts`

Déplacer :

- `clearDropHint` ;
- `dropAllowed` ;
- `insertionPoint` ;
- `showDropHint` ;
- `onDragStart` ;
- `onDragOver` ;
- `onDrop` ;
- `onDragEnd` ;
- `bindDrag`.

API interne :

```ts
export function bindDrag(
  builder: HTMLElement,
  api: BuilderApi
): () => void;
```

Modifier `bindDrag` pour retourner un cleanup explicite retirant ses listeners.

Tests :

- déplacement dans la liste racine ;
- déplacement vers une row ou un block ;
- refus de déposer un parent dans son descendant ;
- cleanup lors de `destroy()`.

### Étape Builder D — Extraire `preview.ts`

Déplacer dans ce module :

- gestion des presets d’erreurs ;
- `syncPreviewErrors` ;
- `checkPreview` ;
- détection des valeurs ;
- reset de preview ;
- `fileName` ;
- `PreviewNode` ;
- `revealTooltip` ;
- `normalizePreview` ;
- `mountPreview`.

API recommandée :

```ts
export interface MountedPreview {
  form: HTMLFormElement;
  destroy(): void;
}

export function mountPreview(
  view: BuilderView,
  publicConfig?: FormConfig
): MountedPreview;
```

Exigences :

1. stocker les fonctions exactes utilisées comme listeners ;
2. les retirer dans `destroy()` ;
3. appeler ensuite `destroyForm(form)` ;
4. remplacer la preview précédente avant d’en monter une nouvelle ;
5. ne pas conserver de référence au formulaire détruit.

`BuilderView` peut conserver `previewMount?: MountedPreview`.

Tests :

- preview rendue ;
- données JSON mises à jour ;
- erreurs intégrées et externes ;
- reset simple et reset avec effacement des valeurs ;
- absence de callback après destruction.

### Étape Builder E — Extraire `builder-controls.ts`

Déplacer :

- `updateClasses` ;
- `setBorderClass` ;
- `setSizeClass` ;
- `visitEditableNodes` ;
- `setInputFlag` ;
- `setLabelsVisible` ;
- `setHelpVisible` ;
- `setTooltipsVisible`.

Ces fonctions restent des transformations explicites recevant `config` et `render`.

Ne pas créer de classe ou de store global.

### Étape Builder F — Extraire `theme-bar.ts`

Déplacer :

- `defaultThemeRoot` ;
- `applySemanticPalette` ;
- `hexColor` ;
- `themeChoice` ;
- `themeFormConfig` ;
- `onThemeChoice` ;
- `paintThemeColor` ;
- `paintTooltipColor` ;
- `paintTextColor` ;
- `onThemeInput` ;
- `bindThemeBar`.

API interne :

```ts
export function bindThemeBar(
  view: BuilderView,
  api: BuilderApi
): () => void;
```

Exigences :

- retourner un cleanup explicite ;
- ne pas importer `index.ts` ;
- conserver l’utilisation du core pour `contrastColor`, `createSemanticPalette`, `renderForm` et `destroyForm`.

Tests :

- changement de thème ;
- changement des couleurs ;
- contraste du tooltip ;
- destruction du builder.

### Étape Builder G — Réduire `index.ts`

À conserver :

- exports publics ;
- `createFormBuilder` ;
- création du `BuilderView` et du `BuilderApi` ;
- orchestration des modules ;
- méthode publique `destroy()`.

Responsabilité de `createFormBuilder` :

1. normaliser la configuration initiale avec `model.ts` ;
2. rendre le shell ;
3. créer `view`, `session` et `api` ;
4. binder editor, drag-drop, preview, contrôles et theme bar ;
5. stocker tous les cleanups ;
6. exposer l’API publique ;
7. dans `destroy()`, exécuter chaque cleanup une seule fois.

Objectif indicatif : réduire `builder/src/index.ts` à environ 150–250 lignes.

### Critères de sortie du builder

- API publique inchangée ;
- ajout, édition, suppression et déplacement fonctionnels ;
- nouveaux types toujours éditables et sérialisables ;
- preview et thèmes fonctionnels ;
- aucun listener actif après `destroy()` ;
- aucun import cyclique ;
- bundle navigateur frais ;
- test d’installation des archives vert.

## Ordre global obligatoire

1. Référence verte.
2. Reset avancé.
3. Contrat `WidgetContext.field`.
4. Timer autocomplete.
5. Padding select.
6. Code mort et lint bloquant.
7. Périmètre qualité.
8. Artefacts orphelins.
9. Mutualisation CSS.
10. Extraction `tooltips.ts`.
11. Extraction `render-html.ts`.
12. Extraction `widget-hosts.ts`.
13. Extraction `form-events.ts`.
14. Réduction de `core/index.ts`.
15. Extraction `builder-view.ts`.
16. Extraction `editor.ts`.
17. Extraction `drag-drop.ts`.
18. Extraction `preview.ts`.
19. Extraction `builder-controls.ts`.
20. Extraction `theme-bar.ts`.
21. Réduction de `builder/index.ts`.
22. Vérification finale des packages et exemples.

## Règles de livraison pour chaque étape

Après chaque étape :

```sh
./node_modules/.bin/biome lint .
./node_modules/.bin/tsc -p tsconfig.typecheck.json --noEmit
npm test
```

Vérifier également :

- aucun widget réimplémenté dans les wrappers ;
- aucune modification manuelle des bundles générés ;
- anciennes configurations toujours compatibles ;
- événements et timers nettoyés par `destroyForm()` ;
- `form.reset()` cohérent entre affichage, validation et `readForm()` ;
- différences entre thèmes explicites et testées ;
- aucune nouvelle dépendance sans nécessité démontrée ;
- aucune modification d’API publique pendant une extraction mécanique ;
- un seul sujet fonctionnel ou structurel par lot ;
- arrêt immédiat du lot si un cycle de modules apparaît.

## Validation finale

1. Build complet.
2. Typecheck complet.
3. Lint sans warning.
4. 70 tests historiques plus les nouveaux tests.
5. Builds React et Vue.
6. Ouverture des presets du builder.
7. Comparaison des bundles avec un build frais.
8. Installation des archives générées et vérification de leurs exports.
9. Test manuel des thèmes default et underline.
10. Test manuel de `form.reset()` sur format, date-range, OTP, autocomplete, tags et address.
