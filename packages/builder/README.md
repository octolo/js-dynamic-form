# @octolo/js-dynamic-form-builder

Constructeur visuel indépendant pour produire une configuration `@octolo/js-dynamic-form`.
Il utilise `@octolo/js-dynamic-form` pour afficher l’aperçu réel.

```js
import { createFormBuilder } from "@octolo/js-dynamic-form-builder";
import "@octolo/js-dynamic-form/style.css";
import "@octolo/js-dynamic-form-builder/style.css";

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

Pour `selectapi`, l’éditeur permet de choisir indépendamment la présentation
des résultats et de la sélection. Le préréglage `inputs/selectapi.html`
montre les sous-titres sur deux lignes et sous le champ, y compris en mode
étiquettes.

La structure commence par le formulaire de départ. Il ne peut pas être supprimé.
Son en-tête, comme celui d’une ligne, d’un bloc ou d’un formulaire imbriqué,
ajoute un input, un bloc, un formulaire, une ligne ou un séparateur.
Ces zones s’imbriquent sans limite. Le texte d’un séparateur est facultatif
et peut être à gauche, au milieu ou à droite.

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
l’interface et l’aperçu. Les couleurs `themeColor`, `themeTextColor` et
`tooltipColor` ne sont écrites sur l’aperçu que lorsqu’elles sont fournies,
ou modifiées dans la barre. Sans personnalisation, la palette CSS du thème
reste active. Un changement émet `formbuilder:colorschemechange`.

Dans le dépôt, les pages de `presets/` peuvent être ouvertes directement sans
serveur. `form/` contient les exemples, dont un formulaire avec tous les
inputs. `inputs/` contient une page par type, avec les options qui changent
son affichage. Les scripts classiques utilisés sont régénérés depuis la racine
avec `npm run build`. Le CSS du cœur et celui du constructeur restent des
imports explicites.
