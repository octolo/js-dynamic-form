const helpByType = {
  text: "Texte libre, sans format imposé.",
  email: "Adresse au format nom@exemple.fr.",
  password: "Saisie masquée. Le bouton peut l’afficher.",
  search: "Filtre les résultats au fil de la frappe.",
  tel: "Numéro joignable, indicatif facultatif.",
  url: "Adresse commençant par https://.",
  number: "Valeur numérique.",
  range: "Faites glisser le curseur.",
  date: "Jour, mois et année.",
  calendar: "Date civile choisie dans une grille mensuelle.",
  timezone: "Fuseau horaire IANA, par exemple Europe/Paris.",
  language: "Langue écrite dans son propre nom.",
  "date-range": "Début et fin.",
  "time-range": "Heure de début et de fin.",
  "datetime-range": "Date et heure de début et de fin.",
  time: "Heure au format 24 h.",
  "datetime-local": "Date et heure.",
  month: "Mois et année.",
  week: "Numéro de semaine.",
  color: "Choisissez une couleur.",
  file: "PDF ou image.",
  hidden: "Valeur envoyée sans être affichée.",
  radio: "Un seul choix.",
  checkbox: "Cochez pour accepter.",
  select: "Choisissez dans la liste.",
  selectapi: "Recherche dans la liste chargée.",
  address: "Commencez à taper une adresse.",
  textarea: "Texte sur plusieurs lignes.",
  trigger: "Aperçu tronqué. Le clic laisse un éditeur externe mettre la valeur à jour.",
  button: "Déclenche une action sans envoyer.",
  submit: "Envoie le formulaire.",
  reset: "Efface les saisies.",
  image: "Envoie le formulaire."
};

function field(name, inputType, label, extra = {}) {
  const help = helpByType[inputType] || "Information complémentaire.";
  return { type: "field", name, inputType, label, help, ...extra };
}

function row(label, fields) {
  return { type: "row", label, fields };
}

function pair(name, inputType, label, extra = {}, rowLabel = "") {
  return row(rowLabel, [
    field(name, inputType, label, extra)
  ]);
}

function textPage(type, label, placeholder, value) {
  return {
    name: label,
    fields: [
      pair("value", type, label, { placeholder, value }),
    ]
  };
}

function withFields(page, fields) {
  return { ...page, fields: [...page.fields, ...fields] };
}

const cities = [
  { value: "paris", label: "Paris" },
  { value: "lyon", label: "Lyon" },
  { value: "lille", label: "Lille" }
];

function datedPage(type, label, value) {
  return {
    name: label,
    fields: [
      pair("value", type, label, { value }),
    ]
  };
}

function actionPage(type, label, value) {
  return {
    name: label,
    fields: [
      pair("action", type, label, { value })
    ]
  };
}

const countries = [
  ["fr", "France"],
  ["be", "Belgique"],
  ["ch", "Suisse"],
  ["de", "Allemagne"],
  ["es", "Espagne"],
  ["it", "Italie"],
  ["pt", "Portugal"],
  ["nl", "Pays-Bas"]
];

function countryOptions(selected = []) {
  return countries.map(([value, label]) => ({
    value,
    label,
    ...(selected.includes(value) ? { selected: true } : {})
  }));
}

function radioOptions() {
  return [
    { value: "a", label: "Choix A", checked: true },
    { value: "b", label: "Choix B" },
    { value: "c", label: "Choix C" }
  ];
}

const listedUsers = {
  url: "https://dummyjson.com/users?limit=30",
  listPath: "response.users",
  valuePath: "id",
  displayPath: "firstName",
  placeholder: "Choisir une personne"
};

const listedProducts = {
  url: "https://dummyjson.com/products?limit=20",
  listPath: "response.products",
  valuePath: "id",
  displayPath: "title",
  hintPath: "description",
  optionDisplay: "stacked",
  selectedDisplay: "below",
  placeholder: "Choisir un produit",
  search: true
};

const nominatimAddress = {
  url: "https://nominatim.openstreetmap.org/search",
  searchParam: "q",
  resultsPath: "",
  displayPaths: ["display_name"],
  params: { format: "json", addressdetails: 1, limit: 5 },
  mappings: {
    text: "display_name",
    addressLine1: { paths: ["address.house_number", "address.road"], strategy: "join", separator: " " },
    city: ["address.city", "address.town", "address.village"],
    postalCode: "address.postcode",
    state: ["address.state", "address.province", "address.region"],
    country: "address.country",
    countryCode: "address.country_code",
    latitude: "lat",
    longitude: "lon"
  },
  minLength: 3,
  debounce: 1000,
  limit: 5,
  attributionLabel: "© OpenStreetMap contributors",
  attributionUrl: "https://www.openstreetmap.org/copyright"
};

const photonAddress = {
  url: "https://photon.komoot.io/api",
  searchParam: "q",
  resultsPath: "features",
  displayPaths: [
    "properties.name",
    "properties.housenumber",
    "properties.street",
    "properties.postcode",
    "properties.city",
    "properties.country"
  ],
  mappings: {
    text: ["properties.name", "properties.street", "properties.city"],
    addressLine1: { paths: ["properties.housenumber", "properties.street"], strategy: "join", separator: " " },
    city: ["properties.city", "properties.town", "properties.village"],
    postalCode: "properties.postcode",
    state: ["properties.state", "properties.region"],
    country: "properties.country",
    countryCode: "properties.countrycode",
    latitude: "geometry.coordinates.1",
    longitude: "geometry.coordinates.0"
  },
  params: { limit: 5 },
  minLength: 3,
  debounce: 400,
  limit: 5,
  attributionLabel: "© OpenStreetMap contributors",
  attributionUrl: "https://www.openstreetmap.org/copyright"
};

const imageSource = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='88' height='32'%3E%3Crect width='88' height='32' fill='%23333'/%3E%3C/svg%3E";

const triggerValue = "<p>Première ligne de l’aperçu, assez longue pour remplir le cadre.</p><p>Deuxième paragraphe, encore du texte pour voir la coupure.</p><p>Troisième paragraphe qui dépasse.</p><p>Quatrième paragraphe, lu seulement avec « Lire la suite ».</p>";

globalThis.JSDynamicFormPresets = {
  text: withFields(textPage("text", "Texte", "Texte libre", "Bonjour"), [
    pair("city", "text", "Ville", {
      appearance: "autocomplete",
      placeholder: "Paris, Lyon…",
      options: cities,
      help: "La valeur doit appartenir à la liste"
    }, "Autocomplétion"),
    pair("freeCity", "text", "Ville libre", {
      appearance: "autocomplete",
      freeValue: true,
      placeholder: "Paris ou une autre ville",
      options: cities,
      help: "Une valeur absente de la liste reste acceptée"
    }, "Autocomplétion"),
    pair("code", "text", "Code", {
      appearance: "otp",
      length: 6,
      mode: "numeric",
      help: "Six cases, chiffres seulement"
    }, "Code"),
    pair("amount", "text", "Montant", {
      format: "currency",
      currency: "EUR",
      value: "1234.5",
      help: "Affichage groupé, euro à droite, valeur canonique 1234.5"
    }, "Formats"),
    pair("share", "text", "Part", {
      format: "percent",
      value: "12.5",
      help: "Pourcentage à droite, valeur canonique 12.5"
    }, "Formats"),
    pair("price", "number", "Prix", {
      format: "currency",
      currency: "EUR",
      value: 42,
      min: 0,
      step: "0.01",
      help: "Champ nombre natif, euro à droite"
    }, "Formats"),
    pair("iban", "text", "IBAN", {
      format: "iban",
      value: "FR7630006000011234567890189",
      help: "Groupes de quatre caractères, valeur sans espaces"
    }, "Formats"),
  ]),
  email: textPage("email", "E-mail", "a@b.c", "ada@exemple.fr"),
  password: {
    name: "Mot de passe",
    fields: [
      pair("shown", "password", "Avec bouton", { revealable: true, help: "Afficher ou masquer", placeholder: "Mot de passe", value: "secret42" }, "Bouton afficher"),
      pair("hidden", "password", "Sans bouton", { placeholder: "Mot de passe", value: "secret42" }, "Sans bouton"),
    ]
  },
  search: withFields(textPage("search", "Recherche", "Rechercher", "formulaire"), [
    pair("city", "search", "Ville", {
      appearance: "autocomplete",
      placeholder: "Rechercher une ville",
      options: cities,
      help: "Suggestions locales pendant la saisie"
    }, "Autocomplétion"),
      ]),
  tel: withFields(textPage("tel", "Téléphone", "06 00 00 00 00", "06 12 34 56 78"), [
    pair("grouped", "tel", "International", {
      format: "phone",
      country: "FR",
      value: "+33612345678",
      help: "Sélecteur de pays ISO et numéro E.164. Le 0 national est retiré."
    }, "Format"),
    pair("limited", "tel", "Quelques pays", {
      format: "phone",
      countries: ["FR", "BE", "CH"],
      help: "Seuls ces pays sont proposés, sans recherche"
    }, "Pays proposés"),
      ]),
  url: textPage("url", "URL", "https://exemple.fr", "https://exemple.fr"),
  number: {
    name: "Nombre",
    fields: [
      pair("value", "number", "Nombre", { help: "De 0 à 100", value: 42, min: 0, max: 100, step: 1 }),
      pair("price", "number", "Montant", { format: "currency", currency: "EUR", value: 42, min: 0, step: "0.01", help: "Affichage en euros, valeur canonique 42" }, "Format"),
      pair("ratio", "number", "Part", { format: "percent", value: 12.5, help: "Affichage en pourcentage, valeur canonique 12.5" }, "Format"),
    ]
  },
  range: {
    name: "Curseur",
    fields: [
      pair("value", "range", "Curseur", { help: "De 0 à 10", value: 5, min: 0, max: 10, step: 1 }),
    ]
  },
  date: datedPage("date", "Date", "2026-11-09"),
  calendar: {
    name: "Calendrier",
    fields: [
      pair("value", "calendar", "Calendrier", { value: "2026-11-09" }),
      pair("bounded", "calendar", "Période autorisée", {
        value: "2026-11-09",
        min: "2026-11-01",
        max: "2026-11-30",
        help: "Seuls les jours de novembre 2026 sont proposés"
      }, "Bornes"),
      pair("sunday", "calendar", "Semaine dès dimanche", {
        value: "2026-11-09",
        weekStartsOn: 0,
        help: "La grille commence le dimanche"
      }, "Début de semaine"),
      pair("english", "calendar", "Visit", {
        value: "2026-11-09",
        locale: "en-GB",
        weekStartsOn: 1,
        help: "Libellés en anglais"
      }, "Locale"),
    ]
  },
  timezone: {
    name: "Fuseau horaire",
    fields: [
      pair("value", "timezone", "Fuseau horaire", { value: "Europe/Paris" }),
      pair("tokyo", "timezone", "Autre zone", {
        value: "Asia/Tokyo",
        help: "La valeur canonique reste l’identifiant IANA"
      }, "Valeur"),
      pair("english", "timezone", "Time zone", {
        value: "Europe/London",
        locale: "en-GB",
        help: "Libellé et décalage selon la locale"
      }, "Locale"),
      pair("api", "selectapi", "Zone géographique", {
        url: "timezones.json",
        value: "Europe/Paris",
        search: true,
        placeholder: "Rechercher un fuseau",
        help: "Liste chargée puis filtrée pendant la saisie"
      }, "Liste API"),
    ]
  },
  language: {
    name: "Langue",
    fields: [
      pair("value", "language", "Langue", { value: "fr", help: "Toutes les langues connues du navigateur" }),
      pair("limited", "language", "Français ou anglais", {
        value: "fr",
        languages: ["fr", "en"],
        help: "Deux choix, sans recherche"
      }, "Langues proposées"),
      pair("flags", "language", "Avec drapeaux", {
        value: "fr-CA",
        languages: ["fr", "fr-CA", "en"],
        flags: { en: "GB" },
        help: "Le drapeau de l’anglais est choisi, les autres suivent la langue"
      }, "Drapeaux"),
    ]
  },
  "date-range": {
    name: "Intervalle de dates",
    fields: [
      pair("stay", "date-range", "Séjour", {
        min: "2026-01-01",
        max: "2026-12-31",
        value: { start: "2026-11-09", end: "2026-11-16" },
        help: "Début et fin, dans les limites de l’année"
      }),
    ]
  },
  "time-range": {
    name: "Intervalle d’heures",
    fields: [
      pair("shift", "time-range", "Horaire", {
        min: "08:00",
        max: "18:00",
        value: { start: "09:00", end: "12:30" },
        help: "Début et fin, dans les limites de la journée"
      }),
    ]
  },
  "datetime-range": {
    name: "Intervalle de date et heure",
    fields: [
      pair("slot", "datetime-range", "Créneau", {
        min: "2026-11-09T08:00",
        max: "2026-11-09T18:00",
        value: { start: "2026-11-09T09:00", end: "2026-11-09T12:30" },
        help: "Début et fin, dans les limites de la journée"
      }),
    ]
  },
  "datetime-local": datedPage("datetime-local", "Date et heure", "2026-11-09T09:00"),
  month: datedPage("month", "Mois", "2026-11"),
  week: datedPage("week", "Semaine", "2026-W46"),
  time: datedPage("time", "Heure", "09:00"),
  color: {
    name: "Couleur",
    fields: [
      pair("value", "color", "Couleur", { value: "#336699" }),
    ]
  },
  file: {
    name: "Fichier",
    fields: [
      { type: "separator", label: "Natif", align: "left" },
      pair("one", "file", "Un fichier", { accept: "image/*,.pdf" }, "Un fichier"),
      pair("files", "file", "Plusieurs fichiers", { accept: "image/*,.pdf", multiple: true }, "Plusieurs fichiers"),
      { type: "separator", label: "Glisser-déposer", align: "left" },
      pair("drop", "file", "Un fichier", { appearance: "dropzone", accept: ".pdf,image/png,image/*", dropLabel: "Déposer un fichier", browseLabel: "Parcourir" }, "Un fichier"),
      pair("drops", "file", "Plusieurs fichiers", { appearance: "dropzone", multiple: true, accept: "image/*,.pdf", showFileList: true }, "Plusieurs fichiers")
    ]
  },
  hidden: {
    name: "Caché",
    fields: [
      pair("token", "hidden", "Jeton", { value: "abc" })
    ]
  },
  radio: {
    name: "Boutons radio",
    fields: [
      pair("picked", "radio", "Choix", { options: radioOptions() }, "Natif"),
      pair("buttons", "radio", "Choix", { appearance: "button", options: radioOptions() }, "Bouton"),
    ]
  },
  checkbox: {
    name: "Case à cocher",
    fields: [
      pair("on", "checkbox", "Case", { checkboxLabel: "J’accepte", checked: true }, "Case"),
      pair("neutral", "checkbox", "Trois états", { tristate: true, checked: null, checkboxLabel: "Publication" }, "Trois états"),
      pair("enabled", "checkbox", "Interrupteur", { appearance: "switch", checkboxLabel: "J’accepte" }, "Interrupteur"),
      pair("dyed", "checkbox", "Couleurs", {
        appearance: "switch",
        checked: false,
        checkboxLabel: "J’accepte",
        stateColors: { false: "#7c3aed", true: "#0369a1" }
      }, "Couleurs"),
      pair("level", "checkbox", "Trois positions", { appearance: "switch", tristate: true, checked: null, checkboxLabel: "Publication" }, "Interrupteur"),
      pair("tinted", "checkbox", "Couleurs", {
        appearance: "switch",
        tristate: true,
        checked: null,
        checkboxLabel: "Publication",
        stateColors: { false: "#7c3aed", null: "#ca8a04", true: "#0369a1" }
      }, "Couleurs"),
      pair("yes", "checkbox", "Bouton", { appearance: "button", checked: true, checkboxLabel: "Publié" }, "Bouton"),
      pair("pending", "checkbox", "Neutre", {
        appearance: "button",
        tristate: true,
        checked: null,
        checkboxLabel: "Publié",
        stateLabels: { true: "Actif", false: "Inactif", null: "Neutre" }
      }, "Bouton"),
      pair("painted", "checkbox", "Couleurs", {
        appearance: "button",
        tristate: true,
        checked: true,
        checkboxLabel: "Publié",
        stateLabels: { true: "Actif", false: "Inactif", null: "Neutre" },
        stateColors: { false: "#7c3aed", null: "#ca8a04", true: "#0369a1" }
      }, "Couleurs"),
      pair("mark", "checkbox", "Icône", {
        appearance: "icon",
        hideCheckboxLabel: true,
        checked: true,
        stateIcons: { true: { text: "★" }, false: { text: "☆" } },
        help: "La case est une icône."
      }, "Icône"),
    ]
  },
  select: {
    name: "Liste",
    fields: [
      pair("one", "select", "Un choix", { options: countryOptions(["fr"]) }, "Liste native"),
      pair("multi", "select", "Plusieurs choix", { help: "Hauteur limitée, avec défilement", multiple: true, options: countryOptions(["fr", "ch"]) }, "Liste native"),
      pair("dual", "select", "Sans recherche", { multiple: true, appearance: "dual-list", options: countryOptions(["fr"]) }, "Deux listes"),
      pair("search", "select", "Avec recherche", { multiple: true, appearance: "dual-list", searchable: true, options: countryOptions(["fr", "ch"]) }, "Deux listes"),
    ]
  },
  selectapi: {
    name: "Liste API",
    fields: [
      pair("closed", "selectapi", "Sans recherche", { ...listedUsers, hintPath: "email" }, "Recherche"),
      pair("local", "selectapi", "Locale", { ...listedUsers, hintPath: "email", search: true, help: "Filtre la liste déjà chargée" }, "Recherche"),
      pair("remote", "selectapi", "Distante", {
        ...listedUsers,
        url: "https://dummyjson.com/users/search?limit=30",
        hintPath: "email",
        search: true,
        searchParam: "q",
        help: "Interroge l’API après 500 ms"
      }, "Recherche"),
      pair("stacked", "selectapi", "Deux lignes", {
        ...listedUsers,
        hintPath: "email",
        optionDisplay: "stacked",
        selectedDisplay: "stacked",
        help: "Le nom et l’e-mail sont affichés sur deux lignes."
      }, "Titre et sous-titre"),
      pair("truncate", "selectapi", "Tronqué", {
        ...listedProducts,
        selectedDisplay: "stacked",
        truncate: "all",
        help: "Le titre et la description sont coupés dans le champ et dans la liste."
      }, "Titre et sous-titre"),
      pair("detailsBelow", "selectapi", "Sous le champ", {
        ...listedUsers,
        hintPath: "email",
        optionDisplay: "stacked",
        selectedDisplay: "below",
        help: "L’e-mail du choix sélectionné apparaît sous le champ."
      }, "Titre et sous-titre"),
      row("Descriptions longues", [
        field("productDetails", "selectapi", "Produit", {
          ...listedProducts,
          help: "La description du produit sélectionné apparaît sous le champ."
        }),
        field("productTags", "selectapi", "Produits", {
          ...listedProducts,
          appearance: "tags",
          placeholder: "Ajouter un produit",
          help: "Chaque produit sélectionné conserve sa description sous le champ."
        })
      ]),
      pair("same", "selectapi", "Sans distinction", { ...listedUsers, search: true }, "Recherche"),
      pair("freeTags", "selectapi", "Valeur libre", {
        appearance: "tags",
        freeValue: true,
        limit: 3,
        placeholder: "Ajouter",
        removeLabel: "Retirer",
        options: [
          { value: "design", label: "Design", selected: true },
          { value: "api", label: "API" }
        ],
        help: "Trois étiquettes au plus, y compris une valeur absente de la liste"
      }, "Étiquettes"),
      pair("tags", "selectapi", "Liste préchargée", {
        appearance: "tags",
        placeholder: "Ajouter",
        removeLabel: "Retirer",
        options: [
          { value: "design", label: "Design", selected: true },
          { value: "api", label: "API" },
          { value: "css", label: "CSS" }
        ],
        help: "Les étiquettes viennent d’une liste locale"
      }, "Étiquettes"),
      pair("tagsApi", "selectapi", "Liste API", {
        ...listedUsers,
        appearance: "tags",
        hintPath: "email",
        search: true,
        help: "Les étiquettes viennent de l’API"
      }, "Étiquettes"),
      pair("tagsDetails", "selectapi", "Détails sous le champ", {
        ...listedUsers,
        appearance: "tags",
        hintPath: "email",
        optionDisplay: "stacked",
        selectedDisplay: "below",
        search: true,
        help: "Les sous-titres des étiquettes sélectionnées apparaissent sous le champ."
      }, "Étiquettes"),
      row("Couleurs", [
        field("violet", "selectapi", "Violet", {
          appearance: "tags",
          tagColor: "#7c3aed",
          placeholder: "Ajouter",
          options: [
            { value: "design", label: "Design", selected: true },
            { value: "api", label: "API" }
          ],
          help: "Fond violet, texte blanc"
        }),
        field("amber", "selectapi", "Ambre", {
          appearance: "tags",
          tagColor: "#fde68a",
          placeholder: "Ajouter",
          options: [
            { value: "css", label: "CSS", selected: true },
            { value: "tests", label: "Tests" }
          ],
          help: "Fond clair, texte noir"
        })
      ]),
    ]
  },
  address: {
    name: "Adresse",
    fields: [
      pair("shipping", "address", "Nominatim", {
        ...nominatimAddress,
        details: "after-select",
        help: "Recherche directe OpenStreetMap, déclenchée après 3 caractères et 1 seconde."
      }),
      pair("pickup", "address", "Photon", {
        ...photonAddress,
        details: "after-select",
        help: "Recherche directe Photon avec champs d’adresse éditables."
      }),
    ]
  },
  textarea: {
    name: "Zone de texte",
    fields: [
      pair("value", "textarea", "Zone de texte", { rows: 3, placeholder: "Votre message", value: "Bonjour" }),
    ]
  },
  trigger: {
    name: "Trigger",
    fields: [
      pair("value", "trigger", "Trigger", { previewLines: 3, emptyLabel: "Aucun contenu", value: triggerValue }),
    ]
  },
  button: actionPage("button", "Bouton", "Action"),
  submit: actionPage("submit", "Bouton d’envoi", "Envoyer"),
  reset: actionPage("reset", "Bouton de réinitialisation", "Réinitialiser"),
  image: {
    name: "Bouton image",
    fields: [
      pair("send", "image", "Bouton image", { src: imageSource, alt: "Envoyer" })
    ]
  }
};
