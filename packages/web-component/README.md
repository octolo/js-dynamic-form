# @octolo/js-dynamic-form-web-component

HTML element for `@octolo/js-dynamic-form`. Rendering, validation, and value
reading stay with the core. The element does not use Shadow DOM: core CSS
applies as-is and must be loaded explicitly.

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
      { type: "field", inputType: "text", name: "name", label: "Name", required: true }
    ]
  };
  form.addEventListener("formchange", (event) => console.log(event.detail));
  form.addEventListener("formsubmit", (event) => {
    console.log(event.detail);
  });
</script>
```

`options.colorScheme` accepts `auto`, `light`, or `dark`. `auto` follows the
system. Other options remain JavaScript properties: the element does not
expose a `color-scheme` attribute.

`config` is `undefined` until a configuration has been assigned. Each read
returns that same reference, without creating an object. Assigning a new
reference replaces the form. Assigning `{ fields: [] }` shows an empty form.
`values` reads the values. `setErrors` and `clearErrors` delegate to the
core. `setErrors(response, adapter)` also accepts a function that converts an
external response into `{ form, fields }`. Nothing is displayed while
`config` is `undefined`.
Removing the element destroys the rendered form. The assigned configuration
is kept and the form is recreated if the element returns to the document.

`<js-dynamic-field>` mounts a single field. `field` receives the field
configuration, `formOptions` the global render options. `fieldchange` emits
the field value, and `value` reads it. Assigning the same reference does not
recreate the field. An invalid configuration throws a `TypeError` and leaves
the element unchanged. The field owns its own `<form>`: place the element in
any container, not inside another form.

```html
<js-dynamic-field id="search"></js-dynamic-field>
<script type="module">
  const search = document.querySelector("#search");
  search.field = {
    type: "field",
    inputType: "search",
    name: "query",
    label: "Search"
  };
  search.addEventListener("fieldchange", (event) => console.log(event.detail));
</script>
```

A `file://` page can load `@octolo/js-dynamic-form/browser.js`, then
`@octolo/js-dynamic-form-web-component/browser.js`. The repository example is
`examples/web-component/index.html`.
