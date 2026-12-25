# @octolo/js-dynamic-form

Librairie vanilla JavaScript. Elle affiche un formulaire à partir d’une config JSON.
Le même cœur sert au constructeur, au Web Component, à React et à Vue.

## Installation

```bash
npm install @octolo/js-dynamic-form
```

Le paquet fonctionne dans un projet JavaScript comme dans un projet TypeScript.
Les déclarations `.d.ts` sont publiées avec le JavaScript. Aucune étape de
compilation n’est demandée au projet qui consomme la librairie.

## Confiance

La configuration est une entrée de confiance. `class`, `style`, les templates
et les widgets produisent du HTML, du CSS ou du code exécuté par la page. Les
styles refusent `url()` et le positionnement de calque. Les champs liste API
et adresse appellent `fetch` sur l’URL indiquée. Une URL relative part avec
les cookies de la page. Une URL `blob:` est acceptée si elle pointe vers
`http:`, `https:`, `file:` ou l’origine opaque `null` des pages `file://`. Ne passez pas une configuration écrite par un
visiteur sans la contrôler au préalable.

```js
import { createField, destroyForm, readForm, renderForm, validateForm } from "@octolo/js-dynamic-form";
import type { FormConfig, FormValues } from "@octolo/js-dynamic-form";
```

L’import de type s’efface à la compilation. Un fichier `.js` importe seulement
les fonctions.

## Usage

```js
import { renderForm, readForm } from "@octolo/js-dynamic-form";

const form = renderForm(document.querySelector("#app"), {
  name: "Contact",
  fields: [
    { type: "field", inputType: "email", name: "email", label: "Email", required: true },
    { type: "separator" },
    {
      type: "fieldset",
      legend: "Adresse",
      fields: [
        { type: "field", inputType: "text", name: "city", label: "Ville" }
      ]
    },
    {
      type: "repeater",
      name: "contacts",
      label: "Contacts",
      form: {
        name: "Contact",
        fields: [
          { type: "field", inputType: "text", name: "name", label: "Nom" }
        ]
      }
    }
  ]
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  console.log(readForm(form));
});
```

### Mise en page en colonnes

Le nœud `columns` dispose ses champs dans une grille de colonnes de même
largeur. La grille devient une colonne sous 40 rem, uniquement avec CSS.
Comme pour `row` et `block`, les noms et valeurs des champs restent à plat
dans le résultat de `readForm`.

```js
{
  type: "columns",
  columns: 2,
  fields: [
    { type: "field", inputType: "text", name: "firstName", label: "Prénom" },
    { type: "field", inputType: "email", name: "email", label: "E-mail" }
  ]
}
```

Le CSS n’est pas injecté. Le chargement reste explicite. Le CSS de structure
est requis. Il assure la disposition des lignes et des contrôles adaptés comme
le mot de passe, les radios et les checkbox :

```js
import "@octolo/js-dynamic-form/style.css";
import "@octolo/js-overlay/style.css";
```

`style.css` importe la structure, le thème par défaut et Glass. Le thème se
choisit avec l’option `theme` (`default`, `glass` ou `none`), qui pose
`data-jdf-theme` sur le formulaire. Glass donne aux contrôles un fond
translucide, un flou et un rayon plus doux, sur le modèle des surfaces de
js-overlay. Le formulaire reste transparent : le thème colore les champs, pas
le canevas. `none` garde les surfaces, le placement et les actions des
contrôles composés, sans le rayon ni les marges du thème. Les couleurs
`themeColor` et `themeTextColor` s’appliquent aussi à `none`. La taille
se règle avec `size` (`small`, `normal`, `large`). Les couleurs d’apparence se passent
avec `themeColor`, `themeTextColor` et `tooltipColor`.

Le thème visuel est distinct du mode de couleur.
`auto` est le mode par défaut : il suit `prefers-color-scheme`. `light` et
`dark` le remplacent. Le CSS réagit au changement du système, sans JavaScript.

```js
renderForm(document.querySelector("#app"), config, { theme: "glass", colorScheme: "dark" });
```

Le formulaire reçoit `data-jdf-color-scheme`. `auto` laisse `color-scheme: light dark`.
Un mode forcé fixe `color-scheme` sur `light` ou `dark`. Les palettes sont dans
`@octolo/js-dynamic-form/themes/palette.css`, importée par les thèmes default et
glass. Un thème tiers peut importer cette palette ou redéfinir les mêmes sélecteurs.
Les mélanges de bordure, de focus et de survol restent dans chaque thème.

`contrastColor(color)` choisit un texte noir ou blanc pour une couleur
hexadécimale explicite. `createSemanticPalette(themeColor)` adapte seulement
success, danger, warning et info à une couleur de fond personnalisée. Ces deux
fonctions ne suivent pas la préférence du système. Une variable CSS posée sur
le formulaire reste prioritaire sur la palette automatique.

L'option `radius` définit le rayon des contrôles indépendamment du thème.
L'option `borderWidth` définit l'épaisseur de bordure de la même façon.
Sans ces options, le thème garde ses rayons par défaut et n'affiche pas de bordure.
Un champ, une ligne ou un autre nœud peut aussi porter `radius` et `borderWidth`
pour ne modifier que cet élément.

```js
renderForm(document.querySelector("#app"), config, { radius: "2px", borderWidth: "1px" });
```

Elle accepte une seule longueur CSS positive ou nulle, par exemple `0`,
`4px`, `0.25rem` ou `50%`. Les valeurs invalides déclenchent une `TypeError`.
`isValidRadius(value)` permet de vérifier une valeur avant de l'utiliser.
Les templates personnalisés reçoivent `FieldView` et `NodeView`, des vues
partielles de la configuration du champ ou du nœud.
Sans cette option, les rayons par défaut varient selon la taille du champ.
Les thèmes personnalisés peuvent utiliser `--jdf-custom-radius` pour la prendre en charge.
Les surfaces extérieures des listes, zones de dépôt et cartes trigger suivent
également ce rayon et la classe `border` appliquée au formulaire ou au champ.
Les séparateurs, bordures internes et formes spécifiques aux widgets restent
distincts. Pour un widget personnalisé, ces variables permettent d'adopter les
mêmes réglages sans ajouter de cadre autour du widget :

```css
.my-widget {
  border: var(--jdf-border-width, 0) solid var(--jdf-border-color, currentColor);
  border-radius: var(--jdf-custom-radius, var(--jdf-radius, 0.25rem));
}
```

`renderForm` écrit le formulaire dans l’élément donné. `readForm` relit les
valeurs : les groupes restent à plat, les sous-formulaires répétables deviennent
des tableaux. Le bouton Add ajoute une ligne, Remove la retire.

`FormValue` inclut `null`. `readForm` le renvoie pour un groupe de boutons
radio sans choix et pour un champ fichier simple vide. Un champ fichier
multiple vide renvoie un tableau vide. Le CSS n’est pas modifié par cette
lecture : il reste à charger explicitement.

`destroyForm(form)` retire les écouteurs ajoutés par `renderForm`, annule les
recherches `selectapi` encore actives, nettoie les widgets et enlève le
formulaire. Un second appel ne produit pas d’erreur.

Pour créer un champ seul, `createField` retourne une instance détachée. Montez-la
dans un conteneur qui n’est pas déjà dans un formulaire ; `control` donne accès
au contrôle natif principal et `destroy()` nettoie l’instance :

```js
const search = createField({
  type: "field",
  inputType: "search",
  name: "query",
  label: "Recherche"
});

search.mount(document.querySelector("#table-search"));
search.control?.focus();
// Quand le champ n’est plus utilisé :
search.destroy();
```

`element` est un formulaire autonome à un champ, nécessaire au cycle de vie des
widgets avancés. Il peut être monté dans un conteneur quelconque, par exemple
un en-tête de tableau, mais pas à l’intérieur d’un autre `<form>`. Pour ajouter
un champ à un formulaire existant, passez-le plutôt dans `renderForm`.

## Adresse

Le champ `address` recherche une adresse, puis conserve une seule valeur objet.
Les sous-champs dépliables restent éditables et resynchronisent cette valeur.

```js
{
  type: "field",
  inputType: "address",
  name: "shipping",
  label: "Adresse de livraison",
  url: "https://nominatim.openstreetmap.org/search",
  params: { format: "json", addressdetails: 1, limit: 5 },
  displayPaths: ["display_name"],
  mappings: {
    addressLine1: {
      paths: ["address.house_number", "address.road"],
      strategy: "join"
    },
    city: ["address.city", "address.town", "address.village"],
    postalCode: "address.postcode",
    country: "address.country",
    latitude: "lat",
    longitude: "lon"
  },
  debounce: 1000,
  details: "after-select"
}
```

`readForm(form)` renvoie par exemple :

```js
{
  shipping: {
    text: "10 rue de Rivoli, 75001 Paris, France",
    addressLine1: "10 rue de Rivoli",
    city: "Paris",
    postalCode: "75001",
    country: "France",
    latitude: "48.855",
    longitude: "2.36"
  }
}
```

Le widget ne connaît aucun fournisseur particulier. L’URL peut viser une API
publique, une instance privée ou un proxy. `searchParam`, `resultsPath`,
`displayPaths`, `params` et `mappings` décrivent directement son format :

```js
{
  type: "field",
  inputType: "address",
  name: "address",
  label: "Adresse",
  url: "/api/addresses",
  searchParam: "query",
  resultsPath: "data.items",
  displayPaths: ["label"],
  params: { locale: "fr" },
  mappings: {
    text: "label",
    city: ["address.city", "address.town"],
    addressLine1: {
      paths: ["address.number", "address.street"],
      strategy: "join",
      separator: " "
    }
  }
}
```

`parts` remplace les champs structurés affichés et permet de choisir leur clé,
leur libellé, leur groupe et leur type. `minLength`, `debounce`, `limit` et
`details` règlent la recherche et le dépliage.

L’action d’effacement est désactivée par défaut pour les champs compatibles ;
`clearable: true` l’active et elle apparaît lorsqu’une valeur existe. Pour une adresse, elle efface aussi les
composants structurés. Les champs désactivés ou en lecture seule ne sont pas
effaçables. Les widgets personnalisés conservent leur propre comportement.

Les exemples fournissent deux associations complètes pour Nominatim et Photon ;
ce ne sont pas des providers intégrés. Ils appellent directement les services
publics uniquement après une saisie. L’exemple Nominatim attend 3 caractères
et une seconde, limite les résultats et utilise le cache mémoire du widget. En production,
respectez les conditions du fournisseur ; un proxy ou une instance dédiée est
préférable pour un trafic soutenu. Les exemples configurent l’attribution
OpenStreetMap avec `attributionLabel` et `attributionUrl`. Elle apparaît sous
forme de © à côté du libellé : le texte est visible au survol ou au focus et
l’icône ouvre le lien lorsqu’une URL HTTP(S) est fournie. Si le libellé est
masqué, l’attribution reste visible au-dessus du contrôle.

## Apparences

L’apparence change le rendu sans changer le type ni le contrat de valeur.
Aucune n’envoie de fichier vers un serveur.

```js
{ type: "field", inputType: "checkbox", name: "enabled", label: "Activé", appearance: "switch" }
{ type: "field", inputType: "checkbox", name: "state", label: "État", tristate: true, checked: null }
{ type: "field", inputType: "checkbox", name: "state", label: "État", appearance: "switch", tristate: true }
{ type: "field", inputType: "checkbox", name: "published", label: "Publication", appearance: "button", tristate: true, stateLabels: { true: "Actif", false: "Inactif", null: "Neutre" } }
{ type: "field", inputType: "radio", name: "size", label: "Taille", appearance: "button", options: [{ value: "s", label: "S" }, { value: "l", label: "L", checked: true }] }
{ type: "field", inputType: "checkbox", name: "preferred", label: "Préféré", appearance: "icon", hideCheckboxLabel: true }
{ type: "field", inputType: "file", name: "documents", label: "Documents", appearance: "dropzone", multiple: true }
{ type: "field", inputType: "select", name: "cities", label: "Villes", multiple: true, appearance: "dual-list", searchable: true, options: [] }
{ type: "field", inputType: "select", name: "places", label: "Lieux", multiple: true, appearance: "tree", options: [{ value: "fr", label: "France", count: 2, children: [{ value: "paris", label: "Paris", selected: true }] }] }
{ type: "field", inputType: "select", name: "steps", label: "Étapes", multiple: true, appearance: "order", options: [{ value: "one", label: "Un", selected: true }, { value: "two", label: "Deux", selected: true }] }
{ type: "field", inputType: "select", name: "layers", label: "Calques", multiple: true, appearance: "toggles", options: [{ value: "work", label: "Travail", selected: true, help: "Chargé", color: "#216b64" }] }
{ type: "field", inputType: "selectapi", name: "skills", label: "Compétences", appearance: "tags", options: [{ value: "design", label: "Design", selected: true }, { value: "api", label: "API" }] }
{ type: "field", inputType: "selectapi", name: "people", label: "Personnes", appearance: "tags", url: "/api/people", listPath: "results", valuePath: "id", displayPath: "name", search: true }
```

Une checkbox ou un interrupteur binaire renvoie `true` ou `false`. Avec
`tristate: true`, les deux restent un seul contrôle et renvoient `true`,
`false` ou `null`. L’interrupteur place alors son curseur à gauche, au centre
ou à droite. Le bouton, case ou radio, utilise les mêmes couleurs : blanc au repos,
vert plein pour l’état actif. Une case neutre reste grise et en italique,
une case inactive reste barrée. `stateLabels` peut remplacer le texte selon l’état.
Le bouton a la même hauteur qu’un `input type="button"`. Le cycle est neutre, actif, puis inactif. La double liste exige
`multiple: true` et renvoie les valeurs dans l’ordre des options. Les étiquettes
(`appearance: "tags"`) ajoutent chaque choix dans le champ et le retirent avec
la croix. Sans `url`, `options` est la liste déjà chargée. Avec `url`, la liste
vient de l’API, en filtre local ou en recherche distante. La valeur lue est un
tableau de chaînes. Sans `tagColor`, le fond suit le contraste du thème. Avec
`tagColor: "#7c3aed"`, le fond prend cette couleur et le texte reste lisible.
`freeValue: true` accepte une étiquette absente de la liste. `limit` borne le
nombre d’étiquettes. Entrée ajoute la saisie, Retour arrière ou Suppr retire
la dernière lorsque le champ de recherche est vide.

Pour une liste provenant d’une API, `displayPath` désigne le titre et
`hintPath` le sous-titre. Par défaut, ils sont affichés sur une ligne, séparés
par un tiret. `optionDisplay: "stacked"` les affiche sur deux lignes dans la
liste. `selectedDisplay` règle séparément la sélection : `"inline"` (défaut),
`"stacked"` pour deux lignes dans le champ, ou `"below"` pour le titre dans le
champ et le sous-titre en dessous. `truncate` coupe le texte trop long au lieu
de le faire passer à la ligne. `"all"` coupe le choix actif et la liste,
`"choice"` seulement la valeur sélectionnée, `"list"` seulement la liste
ouverte. Le texte complet reste disponible au survol de la zone coupée. En mode étiquettes, les sous-titres affichés
sous le champ sont précédés du titre de chaque sélection. Ces options ne
changent pas les valeurs renvoyées ; sans `hintPath`, seul le titre est affiché.

```js
{
  type: "field", inputType: "selectapi", name: "person", label: "Personne",
  url: "/api/people", listPath: "results", valuePath: "id",
  displayPath: "name", hintPath: "email",
  optionDisplay: "stacked", selectedDisplay: "below", truncate: "choice"
}
```

```js
{ type: "field", inputType: "text", name: "city", label: "Ville", appearance: "autocomplete", options: [{ value: "paris", label: "Paris" }] }
{ type: "field", inputType: "text", name: "code", label: "Code", appearance: "otp", length: 6, mode: "numeric" }
{ type: "field", inputType: "tel", name: "phone", label: "Téléphone", format: "phone", country: "FR", value: "+33612345678" }
{ type: "field", inputType: "text", name: "amount", label: "Montant", format: "currency", currency: "EUR" }
{ type: "field", inputType: "text", name: "share", label: "Part", format: "percent" }
{ type: "field", inputType: "text", name: "iban", label: "IBAN", format: "iban" }
{ type: "field", inputType: "calendar", name: "visit", label: "Visite", value: "2026-11-09", weekStartsOn: 1 }
{ type: "field", inputType: "timezone", name: "zone", label: "Zone géographique", value: "Europe/Paris" }
{ type: "field", inputType: "date-range", name: "stay", label: "Séjour", value: { start: "2026-11-09", end: "2026-11-16" } }
{ type: "field", inputType: "time-range", name: "shift", label: "Horaire", value: { start: "09:00", end: "12:30" } }
{ type: "field", inputType: "datetime-range", name: "slot", label: "Créneau", value: { start: "2026-11-09T09:00", end: "2026-11-09T12:30" } }
```

L’autocomplétion renvoie `string` ou `null`. Sans `freeValue`, une valeur
absente des options est effacée. Le code à usage unique renvoie une seule
chaîne. `mode: "text"` accepte autre chose que des chiffres. Les formats
affichent une saisie lisible et `readForm` renvoie la valeur canonique.
Pour `currency` et `percent`, `unitPosition: "left"` ou `"right"` choisit
le côté du symbole ; sans cette option, le placement habituel est conservé.
`format: "phone"` ajoute un sélecteur de pays cherchable (ISO 3166-1 alpha-2,
drapeau emoji) et normalise le numéro en E.164 : avec
FR +33, `06 12 34 56 78` devient `+33612345678`. `country` fixe le pays par
défaut, `FR` sinon. Les autres formats renvoient un montant décimal, un
pourcentage décimal, ou un IBAN en majuscules sans espaces. `calendar` ouvre
une grille mensuelle grégorienne et `readForm` renvoie une date civile
`YYYY-MM-DD`. `timezone` choisit un fuseau IANA et `readForm` renvoie
l’identifiant, par exemple `Europe/Paris`. `date-range`, `time-range` et
`datetime-range` sont des types à part entière. Leur valeur est
`{ start, end }`, chaque côté pouvant être `null`. `min` et `max` bornent
les deux côtés, et la fin doit suivre le début.

`period` ajoute ce même intervalle à n’importe quel autre champ. La fin reste
facultative. `readForm` renvoie alors un objet, comme pour les services : la
valeur du champ est sous `valueKey` (ou `value`), avec `start` et `end`.
`end` vaut `null` tant qu’elle est vide. `min` et `max` se règlent dans
`period`, à part de ceux du champ. Si le champ est obligatoire, le début l’est
aussi, sauf avec `period.required: false`. Une fin sans début est refusée, et
la fin doit suivre le début. `start` et `end` ne peuvent pas servir de
`valueKey` ni de nom de service.

```js
{
  type: "field",
  inputType: "text",
  name: "role",
  label: "Fonction",
  value: "Directrice",
  period: { start: "2024-01-01", end: null }
}
```

`readForm` renvoie `{ role: { value: "Directrice", start: "2024-01-01", end: null } }`.
Le même ajout vaut pour un champ répétable. `start` et `end` rejoignent les services dans chaque objet :

```js
{
  type: "field",
  inputType: "email",
  name: "roles",
  label: "Fonctions",
  repeatable: true,
  valueKey: "label",
  minItems: 1,
  value: "Directrice",
  period: { start: "2024-01-01", end: null },
  services: [
    { type: "checkbox", name: "preferred", title: "Préféré", position: "left" }
  ]
}
```

`readForm` renvoie `{ roles: [{ label: "Directrice", preferred: false, start: "2024-01-01", end: null }] }`.

## Champ trigger

`inputType: "trigger"` ne modifie pas sa valeur. Il affiche un cadre : le titre,
le texte d’aide, puis un aperçu tronqué du contenu. Un clic sur le cadre émet
`jdf-trigger`, avec `detail.name` et `detail.value`. L’application ouvre alors
son propre éditeur, par exemple un texte riche, écrit le résultat dans
`[data-trigger-value]` et émet `input`. L’aperçu suit. « Lire la suite » déplie
seulement l’aperçu. `previewLines` vaut 3 par défaut. `moreLabel`, `lessLabel`
et `emptyLabel` remplacent les libellés. `readForm` renvoie la chaîne brute.

```js
{ type: "field", inputType: "trigger", name: "body", label: "Corps", help: "Visible dans l’aperçu.", previewLines: 3, value: "<p>Bonjour</p>" }

form.addEventListener("jdf-trigger", (event) => {
  const input = event.target.closest("[data-trigger-field]")?.querySelector("[data-trigger-value]");
  if (!(input instanceof HTMLInputElement)) return;
  input.value = editOutside(event.detail.value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
});
```

`createSemanticPalette(themeColor)` calcule les couleurs sémantiques d’une
couleur personnalisée. Elle ne choisit pas le mode clair ou sombre du système :

```js
import { createSemanticPalette } from "@octolo/js-dynamic-form";

for (const [property, value] of Object.entries(createSemanticPalette("#ffffff"))) {
  form.style.setProperty(property, value);
}
```

La palette fournit `--jdf-success`, `--jdf-danger`, `--jdf-warning` et
`--jdf-info`. Le builder l’applique automatiquement lorsque sa couleur de
thème change. L’interrupteur et le bouton sont rouges pour `false` et verts pour `true`. La version à trois états ajoute le gris pour `null`. `stateColors` remplace ces couleurs sur les deux apparences, par exemple `{ false: "#7c3aed", null: "#ca8a04", true: "#0369a1" }`. Ces variables CSS restent
surchargeables.

`configureForm({ widgets })` enregistre un widget global. Le même nom dans les
options de `renderForm` le remplace. `mount()` peut retourner une fonction de
nettoyage, appelée au retrait de l’élément ou par `destroyForm()`. Les widgets
intégrés sont sélectionnés automatiquement par `appearance`.

## Erreurs

À l’envoi, la librairie vérifie les champs et affiche le résultat : un résumé
en tête de formulaire, et le message sous le champ concerné. Le résumé indique
le nombre d’erreurs, puis sépare les erreurs générales des erreurs de champs.
Un envoi invalide est annulé avant les autres écouteurs `submit`.

Les contrôles déjà décrits dans la config suffisent :

- obligatoire vide, y compris une case non cochée ;
- e-mail ou adresse web invalide ;
- expression régulière (`pattern`) ;
- longueur minimale ou maximale ;
- minimum, maximum ou pas.

Un message peut remplacer le texte par défaut :

```js
{
  type: "field",
  inputType: "text",
  name: "code",
  label: "Code",
  required: true,
  pattern: "[A-Z]+",
  messages: {
    valueMissing: "Indiquez un code.",
    patternMismatch: "Utilisez uniquement des lettres majuscules."
  }
}
```

`messages.summary` sur la config du formulaire ajoute une phrase sous le nombre
d’erreurs. `configureForm({ messages })` change les textes de tous les formulaires.

Une erreur venue d’ailleurs, par exemple un e-mail déjà utilisé, s’ajoute avec
`setFormErrors`. Elle reste affichée avec les erreurs de saisie. Modifier un
champ retire uniquement son erreur externe ; les erreurs générales et celles
des autres champs restent affichées. Les erreurs externes ne bloquent pas un
nouvel envoi : le serveur peut ainsi revérifier les données.

```js
import { renderForm, readForm, setFormErrors } from "@octolo/js-dynamic-form";

const form = renderForm(document.querySelector("#app"), config);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const response = await fetch("/inscription", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(readForm(form))
  });
  if (response.ok) return;
  setFormErrors(form, {
    form: "Enregistrement impossible.",
    fields: { email: "Cette adresse e-mail est déjà utilisée." }
  });
});
```

Pour un autre format, fournir une fonction d’adaptation. Elle reçoit la réponse
et renvoie `{ form, fields }` ; les clés de `fields` sont les noms des contrôles
du formulaire, y compris les indices des champs imbriqués.

```js
setFormErrors(form, responseData, data => ({
  form: data.message,
  fields: Object.fromEntries(data.issues.map(issue => [issue.path, issue.messages]))
}));
```

Par exemple, une erreur sur la première ligne d’un formulaire répétable peut
utiliser `rows[0].email`. L’adaptateur doit convertir les chemins et messages
du système utilisé. Une réponse ou un résultat d’adaptation invalide déclenche
une `TypeError`.

`clearFormErrors(form)` retire les erreurs externes et celles de la saisie.
`validateForm(form)` relance la vérification et renvoie `true` quand tout est
valide, y compris en l’absence d’erreurs externes. À l’envoi, seules les
erreurs de validation locales bloquent le gestionnaire `submit`.

Un mot de passe peut proposer l’affichage de sa valeur :

```js
{
  type: "field",
  inputType: "password",
  name: "password",
  label: "Mot de passe",
  revealable: true
}
```

Un séparateur peut rester une simple ligne, ou porter un texte facultatif.
`align` vaut `left`, `center` ou `right`. Sans valeur, le texte est au milieu.

```js
{ type: "separator", label: "Adresse", align: "left" }
```

Des champs peuvent partager une ligne avec un nœud `row` :

```js
{
  type: "row",
  fields: [
    { type: "field", inputType: "text", name: "firstName", label: "Prénom" },
    { type: "field", inputType: "text", name: "lastName", label: "Nom" }
  ]
}
```

Un champ peut produire directement un tableau de valeurs :

```js
{
  type: "field",
  inputType: "email",
  name: "emails",
  label: "Adresses e-mail",
  repeatable: true,
  minItems: 1,
  maxItems: 5,
  addLabel: "Ajouter un e-mail",
  removeLabel: "Supprimer"
}
```

`readForm` renvoie alors `{ emails: ["a@exemple.fr", "b@exemple.fr"] }`.
`required` reste le même indicateur que pour les autres champs. Sur un champ
répétable, il veut dire qu’au moins une valeur est obligatoire.
Les actions de suppression et de déplacement se placent indépendamment avec
`removePosition` et `orderPosition` (`"left"` ou `"right"`, à droite par
défaut). Les boutons monter et descendre restent superposés et n'apparaissent
qu'à partir de deux éléments. Ces options
s'appliquent aussi aux nœuds `repeater`. La période reste sous le contrôle.
En disposition verticale, `removeVerticalPosition` et `orderVerticalPosition`
acceptent `"top"` ou `"bottom"`. Par défaut, les boutons d'ordre sont en haut
et la suppression en bas. Ces options permettent aussi d'empiler les actions
d'un `repeater` sur le côté choisi.

### Native service actions

Any field, including Select API, can expose a native button in its left or right
service slot. Button services use `icon: { text, class }`, the same positioning
options as checkbox services, and the field's disabled state:

```js
services: [{
  type: "button",
  name: "refresh",
  title: "Refresh",
  position: "left",
  icon: { text: "↻" }
}]
```

Activation emits the bubbling, composed `jdf-service-action` event from the
button. Its `FieldServiceActionDetail` contains `name` (the field name), `action`
(the service name), and `value` (the current field or repeatable item value).
The application handles the action; button services do not submit the form,
change values, or turn scalar values into objects. Destroying the form removes
the action listener.

Un champ répétable peut conserver une ligne simple tout en ajoutant des
services iconiques à gauche ou à droite du contrôle. `valueKey` nomme la
valeur principale dans chaque objet :

```js
{
  type: "field",
  inputType: "email",
  name: "emails",
  label: "Adresses e-mail",
  repeatable: true,
  valueKey: "email",
  minItems: 1,
  services: [
    {
      type: "checkbox",
      name: "preferred",
      title: "Adresse préférée",
      help: "Choisit cette adresse comme adresse principale. Une seule peut l’être.",
      position: "left",
      exclusive: true,
      required: true,
      stateIcons: {
        true: { text: "★" },
        false: { text: "☆" }
      }
    },
    {
      type: "checkbox",
      name: "verified",
      title: "Adresse vérifiée",
      help: "Indique que cette adresse a été confirmée.",
      position: "right",
      stateIcons: {
        true: { class: "fa-solid fa-circle-check" },
        false: { class: "fa-regular fa-circle" }
      }
    }
  ]
}
```

La valeur obtenue est
`{ emails: [{ email: "a@exemple.fr", preferred: true, verified: false }] }`.
Un service `exclusive` ne peut être actif que sur une ligne. Avec `required`,
une ligne reste toujours active. Chaque service affiche seulement son icône.
La position par défaut est `"right"`. Sur un contrôle haut, les services
sont empilés sur leur côté. Pour les listes à sélection multiple natives et
les doubles listes, services et actions répétables sont intégrés dans la
surface de la liste, sans second fond. Les autres widgets utilisent par défaut
la même disposition autour de leur rendu ; un widget personnalisé peut aussi
intégrer ces zones dans sa propre surface.
Les services et les actions d'ordre ou de suppression partagent les couleurs
de survol du thème (`--jdf-hover` et `--jdf-hover-text`) lorsqu'ils sont actifs.
Chaque service peut préciser `verticalPosition: "top"` ou `"bottom"` pour
l'aligner en haut ou en bas de son côté. Les éléments sans position verticale
rejoignent le groupe du haut lorsqu'une position est indiquée. L'ordre des
éléments dans chaque groupe est conservé ; le groupe haut précède le groupe bas,
y compris lorsque le contrôle reste sur une ligne. Sans option verticale, la
disposition précédente des services est conservée. Dans un `trigger` non répétable, les
services restent sur une ligne dans l'en-tête ; pour un `trigger` répétable,
ils partagent les zones latérales avec les actions.

```js
{
  type: "field", inputType: "textarea", name: "notes", label: "Notes",
  repeatable: true, rows: 8,
  orderPosition: "left", orderVerticalPosition: "top",
  removePosition: "left", removeVerticalPosition: "bottom",
  services: [
    { type: "checkbox", name: "important", title: "Important", position: "right", verticalPosition: "top" },
    { type: "checkbox", name: "verified", title: "Vérifié", position: "right", verticalPosition: "bottom" }
  ]
}
```
`title` est le nom accessible. `help` est le texte d’aide : il devient
l’infobulle au survol. Sans `help`, l’infobulle reprend `title`.

`stateIcons` accepte une classe CSS et un texte par état. Material Symbols,
Font Awesome ou une bibliothèque propriétaire sont chargés par l’application,
jamais par `@octolo/js-dynamic-form`. Le texte et les classes sont échappés ; du HTML
ou du SVG arbitraire doit passer par un widget ou un template personnalisé.

## Comportements

`visibleWhen` affiche un champ, une ligne, un bloc, un fieldset, un séparateur
ou un répétiteur selon un autre champ. Sans `equals` ni `in`, le bloc apparaît
quand la valeur n’est pas vide. Une case cochée vaut `true`.

```js
{ type: "field", inputType: "text", name: "detail", label: "Précisez", visibleWhen: { field: "other", equals: true } }
```

Un champ masqué n’est ni validé ni renvoyé par `readForm`. Ses contrôles nommés
sont temporairement désactivés : un envoi HTML classique ne les transmet pas
non plus. Leurs valeurs et leur état désactivé initial sont conservés lorsque
le champ redevient visible. Le serveur doit toujours contrôler les données reçues.

`writeForm(form, values)` remplit un formulaire déjà affiché. Les clés absentes
restent inchangées. Les répétiteurs s’ajustent à la longueur du tableau. Un
fichier ne peut pas être recopié depuis du JSON.

`sameAs` exige la même valeur qu’un autre champ. Le message se remplace avec
`messages.sameAsMismatch`. `copy` sur une case recopie `from` vers `to` tant
qu’elle est cochée, puis laisse la copie modifiable.

`autocomplete` est l’attribut HTML du navigateur (`email`, `street-address`,
`new-password`). Les boutons monter et descendre réordonnent un répétiteur et
un champ répétable.

`labels` remplace les textes d’interface, sur le formulaire ou avec
`configureForm({ labels })`. Les textes de validation restent dans `messages`.

```js
labels: {
  search: "Rechercher",
  searchCountry: "Rechercher un pays",
  countryPlaceholder: "Pays, FR ou +33",
  searchAddress: "Rechercher une adresse",
  moveUp: "Monter",
  moveDown: "Descendre",
  clear: "Effacer"
}
```

## Infobulle

`tooltip` place une infobulle js-overlay sur le libellé. Elle s’ouvre au survol,
au focus ou au toucher de l’icône affichée à côté. L’attente avant l’ouverture
est `--jdf-tooltip-delay`, 100 ms par défaut.

La couleur est globale, comme la couleur des champs. Elle peint l’icône et le
fond de l’infobulle. `--jdf-tooltip-color` vaut `--jdf-info` tant qu’elle n’est
pas remplacée. Le texte devient noir ou blanc selon la luminance de cette
couleur, avec le même calcul que `contrastColor`.
`tooltipColor` et `tooltipDelay` règlent une infobulle précise. Le délai se
donne en millisecondes.

```js
form.style.setProperty("--jdf-tooltip-color", "#7c3aed");
form.style.setProperty("--jdf-tooltip-delay", "200ms");

{
  type: "field",
  inputType: "email",
  name: "email",
  label: "E-mail",
  tooltip: "Nous utilisons cette adresse pour vous répondre.",
  tooltipColor: "#0969da",
  tooltipDelay: 400
}
```

Le même réglage accompagne le texte d’un séparateur, d’une ligne, d’un groupe
et d’un sous-formulaire. `hideLabel` masque le libellé et l’icône ensemble.
`hideTooltip` retire l’icône et conserve le libellé.

## Surcharger les templates

`input` sert de fallback à tous les types natifs. Un template portant le nom
du type est prioritaire. `textarea`, `select` et `radio` ont un template
dédié, car leur structure n’est pas celle d’un simple `input`.

```js
import { configureForm, renderForm } from "@octolo/js-dynamic-form";

configureForm({
  templates: {
    input: ({ type, attributes }) =>
      `<input class="control" type="${type}"${attributes}>`,
    textarea: ({ attributes, value, escapeHtml }) =>
      `<textarea class="control"${attributes}>${escapeHtml(value)}</textarea>`
  }
});

renderForm(element, config, {
  templates: {
    text: ({ attributes }) =>
      `<input class="text-control" type="text"${attributes}>`
  }
});
```

La résolution est : type local, `input` local, type global, `input` global,
puis template interne. `field` surcharge l’enveloppe de tous les champs et
`fieldTypes.checkbox` ou `fieldTypes.radio` une enveloppe particulière.

Un template de contrôle ou `render` d'un widget personnalisé peut appeler
`renderServiceSlots()` pour placer les services et actions répétables dans sa
propre surface. La fonction est facultative et n'est fournie que s'il y a des
services ou des actions. Insérez les deux zones retournées, même si l'une est
vide, et appelez-la au plus une fois ; sinon une erreur est levée. Sans appel,
le rendu générique les place autour du contrôle.

```js
const widget = {
  render: ({ attributes, renderServiceSlots }) => {
    const slots = renderServiceSlots?.() ?? { left: "", right: "" };
    return `<div class="my-widget">${slots.left}<input${attributes}>${slots.right}</div>`;
  },
  mount: ({ host }) => { /* initialiser le widget */ }
};
```

Un template `field` ou `fieldTypes` peut également utiliser cette fonction si
le contrôle ne l'a pas déjà appelée. Dans ce cas, utilisez `rawControl` avec les
zones retournées, plutôt que `control`, qui contient déjà l'enveloppe générique
des services. Si le contrôle a intégré les zones, `renderServiceSlots` n'est
plus fourni au template de champ et `control` contient ce rendu intégré.

## Navigateur

`@octolo/js-dynamic-form/browser.js` expose les mêmes fonctions sur `JSDynamicForm`.
Le script peut être chargé par une page `file://`. Chargez aussi
`@octolo/js-overlay/style.css`. Le bundle navigateur embarque déjà le JavaScript
de js-overlay.
