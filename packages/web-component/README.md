# @octolo/js-dynamic-form-web-component

Élément HTML pour `@octolo/js-dynamic-form`. Le rendu, la validation et la lecture des
valeurs restent ceux du cœur. L’élément n’utilise pas de Shadow DOM : le CSS
du cœur s’applique tel quel, et il faut le charger explicitement.

```bash
npm install @octolo/js-dynamic-form @octolo/js-dynamic-form-web-component
```

```html
<link rel="stylesheet" href="node_modules/@octolo/js-overlay/style.css">
<link rel="stylesheet" href="node_modules/@octolo/js-dynamic-form/base.css">
<link rel="stylesheet" href="node_modules/@octolo/js-dynamic-form/themes/default.css">
<js-dynamic-form></js-dynamic-form>
<script type="module">
  import "@octolo/js-dynamic-form-web-component";

  const form = document.querySelector("js-dynamic-form");
  form.config = {
    fields: [
      { type: "field", inputType: "text", name: "name", label: "Nom", required: true }
    ]
  };
  form.addEventListener("formchange", (event) => console.log(event.detail));
  form.addEventListener("formsubmit", (event) => {
    console.log(event.detail);
  });
</script>
```

`options.colorScheme` accepte `auto`, `light` ou `dark`. `auto` suit le système.
Les autres options restent des propriétés JavaScript : l’élément n’expose pas
d’attribut `color-scheme`.

`config` vaut `undefined` tant qu’aucune configuration n’a été affectée. Chaque
lecture renvoie cette même référence, sans créer d’objet. Affecter une nouvelle
référence remplace le formulaire. Affecter `{ fields: [] }` affiche un
formulaire vide. `values` relit les valeurs. `setErrors` et `clearErrors`
délèguent au cœur. `setErrors(response, adapter)` accepte aussi une fonction
qui convertit une réponse externe en `{ form, fields }`. Rien n’est affiché
tant que `config` est `undefined`.
Retirer l’élément détruit le formulaire rendu. La configuration affectée est
conservée et le formulaire est recréé si l’élément revient dans le document.

`<js-dynamic-field>` monte un champ seul. `field` reçoit la configuration du
champ, `formOptions` les options globales de rendu. `fieldchange` émet la
valeur du champ, et `value` la relit. Affecter la même référence ne recrée pas
le champ. Une configuration invalide lève une `TypeError` et laisse l’élément
inchangé. Le champ possède son propre `<form>` : placez l’élément dans un
conteneur quelconque, pas dans un autre formulaire.

```html
<js-dynamic-field id="search"></js-dynamic-field>
<script type="module">
  const search = document.querySelector("#search");
  search.field = {
    type: "field",
    inputType: "search",
    name: "query",
    label: "Recherche"
  };
  search.addEventListener("fieldchange", (event) => console.log(event.detail));
</script>
```

Une page `file://` peut charger `@octolo/js-dynamic-form/browser.js`, puis
`@octolo/js-dynamic-form-web-component/browser.js`. L’exemple du dépôt est
`examples/web-component/index.html`.
