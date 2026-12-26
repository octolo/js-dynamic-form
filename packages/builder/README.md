# @octolo/js-dynamic-form-builder

Standalone visual builder that produces a `@octolo/js-dynamic-form`
configuration. It uses `@octolo/js-dynamic-form` to render the live preview.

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

The root element also emits `formbuilder:change` after every edit:

```js
document.querySelector("#builder").addEventListener("formbuilder:change", event => {
  console.log(event.detail);
});
```

The builder offers every standard HTML `input` type, plus `textarea` and
`select`. `radio` and `select` fields accept an option list in
`value|label|selected` form.
The Clearable option enables the clear action on compatible fields. It is
off by default and visible only when a value exists.
The clearable button in the configuration bar enables or disables that
option on the form fields, including nested fields.

For `selectapi`, the editor can choose result and selection presentation
independently. The `inputs/selectapi.html` preset shows two-line subtitles
and subtitles below the field, including in tags mode.

The structure starts with the initial form. It cannot be deleted.
Each row offers four actions: add, edit, move, and delete.
The + button opens the choice of an input, block, columns, fieldset, form,
row, or separator. On the root form and inside a nested area, the add
happens inside. On an input or separator, the add happens immediately after.
Arrows move the element among its siblings.
These areas nest without a limit. Separator text is optional and can sit on
the left, center, or right.
Columns are available as a nested area; their count is set in the editor
and the grid adapts to small screens with the core CSS.

The `form/fieldset.html` preset shows several groups with legends, including
one that contains a row. A fieldset is editable like the other areas.

The Multiple values option makes a field repeatable. It can set the minimum
and maximum count and the add and remove button labels.

The error panel, on the right under the Preview title, is a library form:
three rows of three checkboxes. They simulate a server response, for example
an email already in use. The button checks the inputs. Then
“Reset with values” restores the sample values after validation. “Full reset”
clears every value, not the structure, as soon as there is data or an error.

`builder.destroy()` removes the preview, then the builder.

`colorScheme` is `auto`, `light`, or `dark`. `auto` follows the system for
the interface and the preview. The Theme list offers Default and Glass, and
replaces the `themes/*.css` stylesheet already loaded by the page. The
`themeColor`, `themeTextColor`, and `tooltipColor` colors are written on the
preview only when they are provided or changed in the bar. Without
customization, the theme CSS palette stays active. A change emits
`formbuilder:colorschemechange`.

The palette can choose a primary color and a secondary color with native
color fields. Primary sets the field background; secondary influences text
and accents. Each can be used alone: secondary is then also used as the
background. Optional Field background, Border, Field text, Hover background,
and Hover text settings take priority over generated colors. They also use a
native color field. Before a change, the fields show the theme colors or the
generated colors. There is no reset-to-default button; recreating the builder
resets the palette.

Generated colors target 4.5:1 contrast for text, 3:1 for the border, and
1.5:1 for the hover background; manually chosen colors are not corrected.
Uncustomized colors follow light or dark mode, including automatically with
the system. The `themeColor`, `themeTextColor` (label text), and
`tooltipColor` settings remain available.

The palette is shown separately from the form JSON. `builder.getPalette()`
returns the CSS variables to apply in `style`; they are not included in
`getConfig()`. Every change notifies `onPaletteChange` and emits
`formbuilder:palettechange` with those variables:

```js
const config = builder.getConfig();
config.style = builder.getPalette();
```

The Radius field sets the preview radius with a single CSS length
(for example `0`, `4px`, or `0.25rem`). Leaving the field empty restores the
default radii. The initial value is set with `formOptions: { radius: "4px" }`.
Use `builder.getRadius()` and `builder.setRadius("4px")` to read or change
it; `builder.setRadius()` restores the default. The
`formbuilder:radiuschange` event contains the value, or `null` on reset.
The Border field sets the thickness in pixels, next to the radius.
`builder.getBorderWidth()` and `builder.setBorderWidth("1px")` do the same;
`formOptions: { borderWidth: "1px" }` sets the initial value. The
`formbuilder:borderwidthchange` event follows the same pattern.
Radius and border are render options, distinct from the JSON returned by
`getConfig()`.
In an element editor, Radius (px) and Border (px) are numeric fields side by
side. An empty value keeps the current appearance; a filled value applies
the override only to that element.

In the repository, `presets/index.html` opens the unified browser. The
component selector distinguishes forms and inputs; the preset selector loads
the matching configuration. Builder, Playground, and Code panels combine as
in js-overlay. The Code panel offers JavaScript, HTML, and FormData. The
framework selector generates Vanilla, React, and Vue examples from the
current configuration. Global options apply theme, size, radius, border, a
color preset, and field settings: label, help, tooltip, clearable,
repeatable, period, unicode, disabled, and required. `preview: false` reuses
the structure editor without mounting the internal preview, when the
Playground owns rendering.
Classic scripts are regenerated from the root with `npm run build`.
Core CSS and builder CSS remain explicit imports.
