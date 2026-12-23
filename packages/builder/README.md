# @octolo/js-dynamic-form-builder

Constructeur visuel indépendant pour produire une configuration `@octolo/js-dynamic-form`.
Il utilise `@octolo/js-dynamic-form` pour afficher l’aperçu réel.

```js
import { createFormBuilder } from "@octolo/js-dynamic-form-builder";
import "@octolo/js-dynamic-form/style.css";
import "@octolo/js-dynamic-form-builder/style.css";
import "@octolo/js-overlay/style.css";

const builder = createFormBuilder(document.querySelector("#builder"), {
  name: "Contact",
  fields: []
}, {
  formOptions: {
    templates: {
      input: ({ type, attributes }) =>
        `<input class="control" type="${type}"${attributes}>`
    }
  }
});

const config = builder.getConfig();
```

L’élément racine émet aussi `formbuilder:change` après chaque modification :

```js
document.querySelector("#builder").addEventListener("formbuilder:change", event => {
  console.log(event.detail);
});
```

Le constructeur propose tous les types `input` HTML standards, ainsi que
`textarea` et `select`. Les champs `radio` et `select` acceptent une liste
d’options au format `valeur|label|selected`.
L’option « Effaçable » active l’action d’effacement des champs compatibles,
désactivée par défaut et visible uniquement lorsqu’une valeur existe.
Le bouton « effaçable » de la barre de configuration active ou désactive cette
option sur les champs du formulaire, y compris les champs imbriqués.

Pour `selectapi`, l’éditeur permet de choisir indépendamment la présentation
des résultats et de la sélection. Le préréglage `inputs/selectapi.html`
montre les sous-titres sur deux lignes et sous le champ, y compris en mode
étiquettes.

La structure commence par le formulaire de départ. Il ne peut pas être supprimé.
Chaque ligne propose quatre actions : ajouter, modifier, déplacer et supprimer.
Le bouton + ouvre le choix d’un input, d’un bloc, de colonnes, d’un fieldset,
d’un formulaire, d’une ligne ou d’un séparateur. Sur le formulaire racine et
dans une zone imbriquée, l’ajout se fait à l’intérieur. Sur un input ou un
séparateur, l’ajout se fait juste après. Les flèches montent ou descendent
l’élément parmi ses voisins.
Ces zones s’imbriquent sans limite. Le texte d’un séparateur est facultatif
et peut être à gauche, au milieu ou à droite.
Les colonnes sont disponibles comme zone imbriquée ; leur nombre se règle
dans l’éditeur et la grille s’adapte aux petits écrans avec le CSS du cœur.

Le préréglage `form/fieldset.html` montre plusieurs groupes avec légende,
dont un contenant une ligne. Un fieldset est éditable comme les autres zones.

L’option « Plusieurs valeurs » rend un champ répétable. Elle permet de régler
le nombre minimum et maximum ainsi que les textes des boutons d’ajout et de
suppression.

Le panneau d’erreurs, à droite sous le titre Aperçu, est un formulaire de la
librairie : trois lignes de trois cases. Elles simulent une réponse du serveur,
par exemple un e-mail déjà utilisé. Le bouton vérifie les saisies. Ensuite,
« Reset avec valeurs » remet les valeurs d’exemple après vérification. « Reset complet »
efface toutes les valeurs, pas la structure, dès qu’il y a une donnée ou une erreur.

`builder.destroy()` retire l’aperçu, puis le constructeur.

`colorScheme` vaut `auto`, `light` ou `dark`. `auto` suit le système pour
l’interface et l’aperçu. La liste Thème propose Défaut et Glass, et remplace
la feuille `themes/*.css` déjà chargée par la page. Les couleurs `themeColor`, `themeTextColor` et
`tooltipColor` ne sont écrites sur l’aperçu que lorsqu’elles sont fournies,
ou modifiées dans la barre. Sans personnalisation, la palette CSS du thème
reste active. Un changement émet `formbuilder:colorschemechange`.

La palette permet de choisir une couleur principale et une couleur secondaire
avec les champs couleur natifs. La principale définit le fond des champs ;
la secondaire influence le texte et les accents. Chacune peut être utilisée
seule : la secondaire sert alors aussi de fond. Les réglages facultatifs
« Fond des champs », « Bordure », « Texte des champs », « Fond au survol » et
« Texte au survol » prennent la priorité sur les couleurs générées. Ils
utilisent eux aussi un champ couleur natif. Avant modification, les champs
affichent les couleurs du thème ou les couleurs générées. Il n'y a pas de
bouton de remise au défaut ; recréer le constructeur réinitialise la palette.

Les couleurs générées visent un contraste de 4,5:1 pour les textes, 3:1 pour
la bordure et 1,5:1 pour le fond au survol ; les couleurs choisies manuellement
ne sont pas corrigées. Les couleurs non personnalisées suivent le mode clair
ou sombre, y compris automatiquement avec le système. Les réglages
`themeColor`, `themeTextColor` (texte des labels) et `tooltipColor` restent
disponibles.

La palette est affichée séparément du JSON du formulaire. `builder.getPalette()`
renvoie les variables CSS à appliquer dans `style` ; elles ne sont pas incluses
dans `getConfig()`. Chaque changement notifie `onPaletteChange` et émet
`formbuilder:palettechange` avec ces variables :

```js
const config = builder.getConfig();
config.style = builder.getPalette();
```

Le champ « Arrondi » règle le rayon de l'aperçu avec une longueur CSS unique
(par exemple `0`, `4px` ou `0.25rem`). Laisser le champ vide rétablit les
rayons par défaut. La valeur initiale se définit par `formOptions: { radius: "4px" }`.
Utilisez `builder.getRadius()` et `builder.setRadius("4px")` pour la lire ou
la modifier ; `builder.setRadius()` rétablit le défaut. L'événement
`formbuilder:radiuschange` contient la valeur, ou `null` lors de la réinitialisation.
Le champ « Bordure » règle l'épaisseur en pixels, à côté de l'arrondi.
`builder.getBorderWidth()` et `builder.setBorderWidth("1px")` font de même ;
`formOptions: { borderWidth: "1px" }` fixe la valeur initiale. L'événement
`formbuilder:borderwidthchange` suit le même schéma.
Le rayon et la bordure sont des options de rendu, distinctes du JSON retourné par `getConfig()`.
Dans l’éditeur d’un élément, « Arrondi (px) » et « Bordure (px) » sont des champs
numériques côte à côte. Une valeur vide conserve l’apparence courante ; une valeur
renseignée n’applique l’override qu’à cet élément.

Dans le dépôt, `presets/index.html` ouvre le navigateur unifié. Le sélecteur
de composant distingue les formulaires et les inputs ; le sélecteur de
préréglage charge la configuration correspondante. Les panneaux Builder,
Playground et Code se combinent comme dans js-overlay. Le panneau Code
propose JavaScript, HTML et FormData. Le sélecteur de
framework génère les exemples Vanilla, React et Vue à partir de la
configuration courante. Les options globales appliquent le thème, la taille,
le rayon, la bordure, un preset de couleurs, ainsi que les réglages de champs :
label, aide, infobulle, effaçable, répétable, période, unicode, désactivé et
obligatoire. `preview: false` réutilise l’éditeur de structure sans monter
l’aperçu interne, lorsque le Playground s’en charge.
Les scripts classiques sont régénérés depuis la racine avec `npm run build`.
Le CSS du cœur et celui du constructeur restent des imports explicites.
