function preferenceEmail(name, label, services) {
  return {
    type: "field",
    inputType: "email",
    name,
    label,
    required: true,
    placeholder: "nom@exemple.fr",
    valueKey: "email",
    help: "Les services s’affichent à côté de l’adresse.",
    services: services.map(service => {
      const { exclusive, required, ...configured } = service;
      return configured;
    })
  };
}

function preferenceRow(name, label, services) {
  return {
    type: "row",
    label,
    fields: [
      preferenceEmail(name, "Adresse", services)
    ]
  };
}

globalThis.JSDynamicFormPresets = {
  fieldset: {
    name: "Fieldsets",
    fields: [
      {
        type: "fieldset",
        legend: "Identité",
        tooltip: "Informations personnelles",
        fields: [
          { type: "field", inputType: "text", name: "firstName", label: "Prénom", value: "Camille" },
          { type: "field", inputType: "text", name: "lastName", label: "Nom" }
        ]
      },
      {
        type: "fieldset",
        legend: "Adresse",
        fields: [
          { type: "field", inputType: "text", name: "street", label: "Rue" },
          {
            type: "row",
            fields: [
              { type: "field", inputType: "text", name: "postalCode", label: "Code postal" },
              { type: "field", inputType: "text", name: "city", label: "Ville" }
            ]
          }
        ]
      },
      {
        type: "fieldset",
        legend: "Préférences",
        fields: [
          { type: "field", inputType: "checkbox", name: "newsletter", label: "Newsletter", checkboxLabel: "Recevoir les actualités" }
        ]
      }
    ]
  },
  email: {
    name: "Envoyer un e-mail",
    fields: [
      {
        type: "row",
        label: "From",
        class: "jdf-row-line border",
        fields: [
          { type: "field", inputType: "text", name: "fromName", label: "Nom", placeholder: "Nom", hideLabel: true, required: true },
          { type: "field", inputType: "email", name: "from", label: "E-mail", placeholder: "E-mail", hideLabel: true, required: true }
        ]
      },
      {
        type: "row",
        label: "To",
        class: "jdf-row-line border",
        fields: [
          {
            type: "repeater",
            name: "to",
            label: "Destinataires",
            hideLabel: true,
            minItems: 1,
            maxItems: 5,
            addLabel: "Ajouter un destinataire",
            removeLabel: "Supprimer",
            form: {
              fields: [
                {
                  type: "row",
                  label: "Destinataire",
                  fields: [
                    { type: "field", inputType: "text", name: "name", label: "Nom", placeholder: "Nom", hideLabel: true },
                    { type: "field", inputType: "email", name: "email", label: "E-mail", placeholder: "E-mail", hideLabel: true, required: true }
                  ]
                }
              ]
            }
          }
        ]
      },
      { type: "separator", label: "Message", align: "left" },
      { type: "field", inputType: "text", name: "subject", label: "Objet", placeholder: "Objet", hideLabel: true, maxLength: 120, required: true },
      { type: "field", inputType: "textarea", name: "message", label: "Message", placeholder: "Message", hideLabel: true, rows: 8, required: true },
      { type: "separator", label: "Pièces jointes", align: "right" },
      { type: "field", inputType: "file", name: "attachments", label: "Pièces jointes", hideLabel: true, multiple: true },
      { type: "field", inputType: "submit", name: "send", label: "Envoi", hideLabel: true, value: "Envoyer" }
    ]
  },
  contact: {
    name: "Contact",
    fields: [
      {
        type: "row",
        label: "Identité",
        fields: [
          { type: "field", inputType: "text", name: "firstName", label: "Prénom", required: true },
          { type: "field", inputType: "text", name: "lastName", label: "Nom", required: true }
        ]
      },
      {
        type: "row",
        label: "Coordonnées",
        fields: [
          { type: "field", inputType: "email", name: "email", label: "E-mails", required: true, repeatable: true, minItems: 1, maxItems: 3, valueKey: "email", addLabel: "Ajouter un e-mail", removeLabel: "Supprimer", period: { start: "2024-01-01" } },
          { type: "field", inputType: "tel", name: "phone", label: "Téléphones", repeatable: true, minItems: 0, maxItems: 3, addLabel: "Ajouter un téléphone", removeLabel: "Supprimer", period: true },
          { type: "field", inputType: "tel", name: "mobile", label: "Mobile", format: "phone", country: "FR", value: "+33612345678" }
        ]
      },
      { type: "separator", label: "Demande", align: "center" },
      {
        type: "field",
        inputType: "select",
        name: "subject",
        label: "Sujet",
        required: true,
        options: [
          { value: "question", label: "Question", selected: true },
          { value: "quote", label: "Demande de devis" },
          { value: "support", label: "Assistance" }
        ]
      },
      { type: "field", inputType: "textarea", name: "message", label: "Message", rows: 6, required: true },
      { type: "separator", label: "Consentement", align: "left" },
      {
        type: "field",
        inputType: "checkbox",
        name: "consent",
        label: "Consentement",
        checkboxLabel: "J’accepte d’être recontacté",
        required: true
      },
      { type: "field", inputType: "submit", name: "send", label: "Envoi", value: "Envoyer" }
    ]
  },
  registration: {
    name: "Inscription",
    fields: [
      {
        type: "row",
        label: "Compte",
        fields: [
          { type: "field", inputType: "text", name: "username", label: "Nom d’utilisateur", minLength: 3, required: true },
          { type: "field", inputType: "email", name: "email", label: "E-mail", required: true }
        ]
      },
      {
        type: "row",
        label: "Mot de passe",
        fields: [
          { type: "field", inputType: "password", name: "password", label: "Mot de passe", minLength: 8, revealable: true, required: true },
          { type: "field", inputType: "password", name: "passwordConfirmation", label: "Confirmation", minLength: 8, revealable: true, required: true }
        ]
      },
      { type: "separator", label: "Profil", align: "left" },
      { type: "field", inputType: "date", name: "birthDate", label: "Date de naissance" },
      { type: "separator", label: "Validation", align: "right" },
      {
        type: "field",
        inputType: "checkbox",
        name: "terms",
        label: "Conditions",
        checkboxLabel: "J’accepte les conditions d’utilisation",
        required: true
      },
      { type: "field", inputType: "submit", name: "register", label: "Inscription", value: "Créer mon compte" }
    ]
  },
  survey: {
    name: "Sondage",
    fields: [
      { type: "separator", label: "Avis", align: "left" },
      {
        type: "field",
        inputType: "radio",
        name: "rating",
        label: "Satisfaction",
        required: true,
        options: [
          { value: "1", label: "Insatisfait" },
          { value: "2", label: "Moyen" },
          { value: "3", label: "Satisfait", checked: true }
        ]
      },
      {
        type: "field",
        inputType: "select",
        name: "features",
        label: "Fonctionnalités utilisées",
        multiple: true,
        options: [
          { value: "builder", label: "Constructeur", selected: true },
          { value: "renderer", label: "Rendu" },
          { value: "themes", label: "Thèmes", selected: true },
          { value: "validation", label: "Validation" },
          { value: "errors", label: "Erreurs" },
          { value: "presets", label: "Préréglages" },
          { value: "repeaters", label: "Répéteurs" },
          { value: "files", label: "Fichiers" }
        ]
      },
      { type: "separator", label: "Commentaire", align: "center" },
      { type: "field", inputType: "textarea", name: "comment", label: "Commentaire", rows: 5 },
      { type: "separator", label: "Suite", align: "right" },
      {
        type: "field",
        inputType: "checkbox",
        name: "followUp",
        label: "Suivi",
        checkboxLabel: "Je souhaite être recontacté"
      },
      { type: "field", inputType: "submit", name: "send", label: "Envoi", value: "Répondre" }
    ]
  },
  allInputs: {
    name: "Tous les inputs",
    fields: [
      { type: "separator", label: "Texte", align: "left" },
      {
        type: "row",
        label: "Saisie",
        fields: [
          { type: "field", inputType: "text", name: "text", label: "Texte", placeholder: "Texte libre", value: "Bonjour" },
          { type: "field", inputType: "email", name: "email", label: "E-mail", placeholder: "a@b.c", value: "ada@exemple.fr" },
          { type: "field", inputType: "password", name: "password", label: "Mot de passe", placeholder: "Mot de passe", value: "secret42", revealable: true }
        ]
      },
      {
        type: "row",
        label: "Contact",
        fields: [
          { type: "field", inputType: "search", name: "search", label: "Recherche", placeholder: "Rechercher", value: "formulaire" },
          { type: "field", inputType: "tel", name: "tel", label: "Téléphone", placeholder: "06 00 00 00 00", value: "06 12 34 56 78" },
          { type: "field", inputType: "url", name: "url", label: "URL", placeholder: "https://exemple.fr", value: "https://exemple.fr" }
        ]
      },
      { type: "separator", label: "Valeurs", align: "center" },
      {
        type: "row",
        label: "Nombres",
        fields: [
          { type: "field", inputType: "number", name: "number", label: "Nombre", value: 42, min: 0, max: 100, step: 1 },
          { type: "field", inputType: "range", name: "range", label: "Curseur", value: 5, min: 0, max: 10, step: 1 },
          { type: "field", inputType: "color", name: "color", label: "Couleur", value: "#336699" }
        ]
      },
      { type: "separator", label: "Calendrier", align: "right" },
      {
        type: "row",
        label: "Dates",
        fields: [
          { type: "field", inputType: "date", name: "date", label: "Date", value: "2026-11-09" },
          { type: "field", inputType: "calendar", name: "visit", label: "Visite", value: "2026-11-09" },
          { type: "field", inputType: "timezone", name: "zone", label: "Zone géographique", value: "Europe/Paris" },
          { type: "field", inputType: "language", name: "language", label: "Langue", value: "fr", languages: ["fr", "en"] },
          {
            type: "field",
            inputType: "date-range",
            name: "stay",
            label: "Séjour",
            min: "2026-01-01",
            max: "2026-12-31",
            value: { start: "2026-11-09", end: "2026-11-16" }
          },
          { type: "field", inputType: "time", name: "time", label: "Heure", value: "09:00" },
          {
            type: "field",
            inputType: "time-range",
            name: "shift",
            label: "Horaire",
            min: "08:00",
            max: "18:00",
            value: { start: "09:00", end: "12:30" }
          },
          {
            type: "field",
            inputType: "datetime-range",
            name: "slot",
            label: "Créneau",
            min: "2026-11-09T08:00",
            max: "2026-11-09T18:00",
            value: { start: "2026-11-09T09:00", end: "2026-11-09T12:30" }
          },
          { type: "field", inputType: "datetime-local", name: "datetime", label: "Date et heure", value: "2026-11-09T09:00" },
          { type: "field", inputType: "month", name: "month", label: "Mois", value: "2026-11" },
          { type: "field", inputType: "week", name: "week", label: "Semaine", value: "2026-W46" }
        ]
      },
      { type: "separator", label: "Listes", align: "left" },
      {
        type: "row",
        label: "Liste native",
        fields: [
          {
            type: "field",
            inputType: "select",
            name: "country",
            label: "Un choix",
            options: [
              { value: "fr", label: "France", selected: true },
              { value: "be", label: "Belgique" },
              { value: "ch", label: "Suisse" }
            ]
          },
          {
            type: "field",
            inputType: "select",
            name: "countries",
            label: "Plusieurs choix",
            multiple: true,
            options: [
              { value: "fr", label: "France", selected: true },
              { value: "be", label: "Belgique" },
              { value: "ch", label: "Suisse", selected: true },
              { value: "de", label: "Allemagne" },
              { value: "es", label: "Espagne" },
              { value: "it", label: "Italie" },
              { value: "pt", label: "Portugal" },
              { value: "nl", label: "Pays-Bas" }
            ]
          }
        ]
      },
      {
        type: "row",
        label: "Liste API",
        fields: [
          {
            type: "field",
            inputType: "selectapi",
            name: "personLocal",
            label: "Recherche locale",
            url: "https://dummyjson.com/users?limit=30",
            listPath: "response.users",
            valuePath: "id",
            displayPath: "firstName",
            hintPath: "email",
            placeholder: "Choisir une personne",
            search: true
          },
          {
            type: "field",
            inputType: "selectapi",
            name: "zoneSearch",
            label: "Zone géographique",
            url: "timezones.json",
            value: "Europe/Paris",
            search: true,
            placeholder: "Rechercher un fuseau"
          },
          {
            type: "field",
            inputType: "selectapi",
            name: "personRemote",
            label: "Recherche distante",
            url: "https://dummyjson.com/users/search?limit=30",
            listPath: "response.users",
            valuePath: "id",
            displayPath: "firstName",
            hintPath: "email",
            placeholder: "Choisir une personne",
            search: true,
            searchParam: "q"
          }
        ]
      },
      {
        type: "row",
        label: "Étiquettes",
        fields: [
          {
            type: "field",
            inputType: "selectapi",
            name: "skills",
            label: "Liste préchargée",
            appearance: "tags",
            placeholder: "Ajouter une étiquette",
            options: [
              { value: "design", label: "Design", selected: true },
              { value: "api", label: "API" },
              { value: "css", label: "CSS" },
              { value: "tests", label: "Tests" }
            ]
          },
          {
            type: "field",
            inputType: "selectapi",
            name: "taggedPeople",
            label: "Liste API",
            appearance: "tags",
            url: "https://dummyjson.com/users?limit=30",
            listPath: "response.users",
            valuePath: "id",
            displayPath: "firstName",
            hintPath: "email",
            placeholder: "Ajouter une personne",
            search: true
          }
        ]
      },
      {
        type: "row",
        label: "Couleurs d’étiquettes",
        fields: [
          {
            type: "field",
            inputType: "selectapi",
            name: "violetTags",
            label: "Violet",
            appearance: "tags",
            tagColor: "#7c3aed",
            placeholder: "Ajouter",
            options: [
              { value: "design", label: "Design", selected: true },
              { value: "api", label: "API" }
            ]
          },
          {
            type: "field",
            inputType: "selectapi",
            name: "amberTags",
            label: "Ambre",
            appearance: "tags",
            tagColor: "#fde68a",
            placeholder: "Ajouter",
            options: [
              { value: "css", label: "CSS", selected: true },
              { value: "tests", label: "Tests" }
            ]
          }
        ]
      },
      { type: "separator", label: "Champs avancés", align: "left" },
      {
        type: "row",
        label: "Autocomplétion",
        fields: [
          {
            type: "field",
            inputType: "text",
            name: "city",
            label: "Ville",
            appearance: "autocomplete",
            placeholder: "Paris, Lyon…",
            options: [
              { value: "paris", label: "Paris" },
              { value: "lyon", label: "Lyon" },
              { value: "lille", label: "Lille" }
            ]
          },
          {
            type: "field",
            inputType: "search",
            name: "citySearch",
            label: "Recherche libre",
            appearance: "autocomplete",
            freeValue: true,
            placeholder: "Paris ou une autre ville",
            options: [
              { value: "paris", label: "Paris" },
              { value: "lyon", label: "Lyon" },
              { value: "lille", label: "Lille" }
            ]
          }
        ]
      },
      {
        type: "row",
        label: "Formats",
        fields: [
          { type: "field", inputType: "tel", name: "phone", label: "Téléphone", format: "phone", country: "FR", value: "+33612345678" },
          { type: "field", inputType: "text", name: "amount", label: "Montant", format: "currency", currency: "EUR", value: "1234.5" },
          { type: "field", inputType: "number", name: "price", label: "Prix", format: "currency", currency: "EUR", value: 42, min: 0, step: "0.01" },
          { type: "field", inputType: "text", name: "share", label: "Part", format: "percent", value: "12.5" },
          { type: "field", inputType: "text", name: "iban", label: "IBAN", format: "iban", value: "FR7630006000011234567890189" }
        ]
      },
      {
        type: "row",
        label: "Code et étiquettes",
        fields: [
          { type: "field", inputType: "text", name: "code", label: "Code", appearance: "otp", length: 6, mode: "numeric" },
          {
            type: "field",
            inputType: "selectapi",
            name: "freeSkills",
            label: "Étiquettes libres",
            appearance: "tags",
            freeValue: true,
            limit: 3,
            placeholder: "Ajouter",
            options: [
              { value: "design", label: "Design", selected: true },
              { value: "api", label: "API" }
            ]
          }
        ]
      },
      { type: "separator", label: "Fichiers", align: "center" },
      {
        type: "row",
        label: "Documents",
        fields: [
          { type: "field", inputType: "file", name: "file", label: "Un fichier", accept: "image/*,.pdf" },
          { type: "field", inputType: "file", name: "files", label: "Plusieurs fichiers", accept: "image/*,.pdf", multiple: true }
        ]
      },
      { type: "separator", label: "Choix", align: "right" },
      {
        type: "row",
        label: "Options",
        fields: [
          {
            type: "field",
            inputType: "radio",
            name: "radio",
            label: "Boutons radio",
            options: [
              { value: "a", label: "Choix A", checked: true },
              { value: "b", label: "Choix B" },
              { value: "c", label: "Choix C" }
            ]
          },
          { type: "field", inputType: "checkbox", name: "checkbox", label: "Case", checkboxLabel: "J’accepte les conditions", checked: true }
        ]
      },
      { type: "separator", label: "Message", align: "left" },
      { type: "field", inputType: "textarea", name: "message", label: "Zone de texte", placeholder: "Votre message", value: "Bonjour,", rows: 4 },
      {
        type: "field",
        inputType: "trigger",
        name: "notes",
        label: "Trigger",
        previewLines: 3,
        emptyLabel: "Aucun contenu",
        value: "<p>Première ligne de l’aperçu, assez longue pour remplir le cadre.</p><p>Deuxième paragraphe, encore du texte pour voir la coupure.</p><p>Troisième paragraphe qui dépasse.</p><p>Quatrième paragraphe, lu seulement avec « Lire la suite ».</p>"
      },
      { type: "field", inputType: "hidden", name: "token", label: "Jeton", value: "abc" },
      { type: "separator", label: "Actions", align: "right" },
      {
        type: "row",
        label: "Boutons",
        fields: [
          { type: "field", inputType: "button", name: "button", label: "Bouton", value: "Action" },
          { type: "field", inputType: "submit", name: "submit", label: "Envoi", value: "Envoyer" },
          { type: "field", inputType: "reset", name: "reset", label: "Réinitialisation", value: "Réinitialiser" },
          {
            type: "field",
            inputType: "image",
            name: "image",
            label: "Image",
            alt: "Envoyer",
            src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='88' height='32'%3E%3Crect width='88' height='32' fill='%23333'/%3E%3C/svg%3E"
          }
        ]
      }
    ]
  },
  preferences: {
    name: "Services",
    fields: [
      preferenceRow("material", "Material Symbols", [
        {
          type: "checkbox",
          name: "preferred",
          title: "Adresse préférée",
          help: "Choisit cette adresse comme adresse principale. Une seule peut l’être.",
          position: "left",
          exclusive: true,
          required: true,
          stateIcons: {
            true: { class: "material-symbols-outlined", text: "star" },
            false: { class: "material-symbols-outlined", text: "star_outline" }
          }
        },
        {
          type: "checkbox",
          name: "marketing",
          title: "Démarchage marketing autorisé",
          help: "Autorise l’envoi de messages commerciaux à cette adresse.",
          stateIcons: {
            true: { class: "material-symbols-outlined", text: "campaign" },
            false: { class: "material-symbols-outlined", text: "notifications_off" }
          }
        },
        {
          type: "checkbox",
          name: "verified",
          title: "Adresse vérifiée",
          help: "Indique que cette adresse a été confirmée.",
          stateIcons: {
            true: { class: "material-symbols-outlined", text: "verified" },
            false: { class: "material-symbols-outlined", text: "radio_button_unchecked" }
          }
        }
      ]),
      preferenceRow("fontAwesome", "Font Awesome", [
        {
          type: "checkbox",
          name: "preferred",
          title: "Adresse préférée",
          help: "Choisit cette adresse comme adresse principale. Une seule peut l’être.",
          position: "left",
          exclusive: true,
          required: true,
          stateIcons: {
            true: { class: "fa-solid fa-star" },
            false: { class: "fa-regular fa-star" }
          }
        },
        {
          type: "checkbox",
          name: "marketing",
          title: "Démarchage marketing autorisé",
          help: "Autorise l’envoi de messages commerciaux à cette adresse.",
          stateIcons: {
            true: { class: "fa-solid fa-bullhorn" },
            false: { class: "fa-solid fa-ban" }
          }
        },
        {
          type: "checkbox",
          name: "verified",
          title: "Adresse vérifiée",
          help: "Indique que cette adresse a été confirmée.",
          stateIcons: {
            true: { class: "fa-solid fa-circle-check" },
            false: { class: "fa-regular fa-circle" }
          }
        }
      ])
    ]
  },
  structure: {
    name: "Structure",
    fields: [
      { type: "separator", label: "Séparateurs", align: "left" },
      { type: "separator" },
      { type: "separator", label: "À gauche", align: "left" },
      { type: "separator", label: "Au centre" },
      { type: "separator", label: "À droite", align: "right" },
      { type: "separator", label: "Lignes", align: "left" },
      {
        type: "row",
        label: "Deux champs",
        fields: [
          { type: "field", inputType: "text", name: "firstName", label: "Prénom", help: "Champ de gauche de la ligne." },
          { type: "field", inputType: "text", name: "lastName", label: "Nom", help: "Champ de droite de la ligne." }
        ]
      },
      {
        type: "row",
        label: "Trois champs",
        fields: [
          { type: "field", inputType: "email", name: "email", label: "E-mail", help: "La ligne se partage en trois." },
          { type: "field", inputType: "tel", name: "phone", label: "Téléphone", help: "Même ligne, deuxième colonne." },
          { type: "field", inputType: "text", name: "city", label: "Ville", help: "Même ligne, troisième colonne." }
        ]
      },
      {
        type: "row",
        fields: [
          { type: "field", inputType: "text", name: "company", label: "Société", help: "Ligne sans libellé." },
          { type: "field", inputType: "text", name: "role", label: "Fonction", help: "Les deux champs restent côte à côte." }
        ]
      },
      {
        type: "row",
        label: "Sans retour",
        class: "jdf-nowrap",
        fields: [
          { type: "field", inputType: "text", name: "code", label: "Code", help: "Cette ligne ne passe pas à la ligne." },
          { type: "field", inputType: "text", name: "desk", label: "Bureau", help: "Les champs restent sur une seule rangée." },
          { type: "field", inputType: "text", name: "floor", label: "Étage", help: "Troisième champ de la même rangée." }
        ]
      },
      { type: "separator", label: "Blocs", align: "center" },
      {
        type: "row",
        label: "Côte à côte",
        fields: [
          {
            type: "block",
            style: "padding: 0.75rem; border: 1px dashed var(--jdf-border-color, currentColor); border-radius: 0.25rem",
            fields: [
              { type: "field", inputType: "text", name: "blockLeftTop", label: "Bloc gauche, haut", help: "Un bloc empile ses champs." },
              { type: "field", inputType: "text", name: "blockLeftBottom", label: "Bloc gauche, bas", help: "Le second champ est sous le premier." }
            ]
          },
          {
            type: "block",
            style: "padding: 0.75rem; border: 1px dashed var(--jdf-border-color, currentColor); border-radius: 0.25rem",
            fields: [
              { type: "field", inputType: "text", name: "blockRightTop", label: "Bloc droit, haut", help: "Ce bloc partage la ligne avec le gauche." },
              { type: "separator", label: "Dans le bloc", align: "left" },
              { type: "field", inputType: "text", name: "blockRightBottom", label: "Bloc droit, bas", help: "Un séparateur peut couper un bloc." }
            ]
          }
        ]
      },
      {
        type: "block",
        style: "padding: 0.75rem; border: 1px dashed var(--jdf-border-color, currentColor); border-radius: 0.25rem",
        fields: [
          {
            type: "row",
            label: "Dans le bloc",
            fields: [
              { type: "field", inputType: "text", name: "street", label: "Rue", help: "Une ligne peut vivre dans un bloc." },
              { type: "field", inputType: "text", name: "postalCode", label: "Code postal", help: "Les deux champs partagent cette ligne." }
            ]
          },
          { type: "field", inputType: "text", name: "country", label: "Pays", help: "Ce champ occupe toute la largeur du bloc." }
        ]
      },
      { type: "separator", label: "Sous-formulaires", align: "right" },
      {
        type: "repeater",
        name: "contacts",
        label: "Contacts",
        minItems: 1,
        maxItems: 3,
        addLabel: "Ajouter un contact",
        removeLabel: "Supprimer ce contact",
        form: {
          name: "Contact",
          fields: [
            {
              type: "row",
              label: "Identité",
              fields: [
                { type: "field", inputType: "text", name: "name", label: "Nom", help: "Champ du sous-formulaire." },
                { type: "field", inputType: "email", name: "email", label: "E-mail", help: "Même ligne, dans le sous-formulaire." }
              ]
            },
            {
              type: "repeater",
              name: "phones",
              label: "Téléphones",
              minItems: 1,
              maxItems: 3,
              addLabel: "Ajouter un téléphone",
              removeLabel: "Supprimer ce téléphone",
              form: {
                name: "Téléphone",
                fields: [
                  { type: "field", inputType: "tel", name: "number", label: "Numéro", help: "Sous-formulaire imbriqué dans le contact." }
                ]
              }
            }
          ]
        }
      },
      { type: "field", inputType: "submit", name: "send", label: "Envoi", hideLabel: true, value: "Envoyer", help: "Envoie la structure saisie." }
    ]
  },
  visibility: {
    name: "Affichage conditionnel",
    fields: [
      { type: "field", inputType: "checkbox", name: "other", label: "Précision", checkboxLabel: "Je veux préciser", help: "La ligne suivante n’apparaît que si la case est cochée." },
      { type: "field", inputType: "text", name: "detail", label: "Précisez", required: true, visibleWhen: { field: "other", equals: true }, help: "Obligatoire seulement lorsqu’il est affiché." },
      { type: "field", inputType: "select", name: "delivery", label: "Livraison", options: [
        { value: "same", label: "Identique à la facturation" },
        { value: "other", label: "Une autre adresse" }
      ], help: "Le bloc d’adresse dépend de ce choix." },
      { type: "fieldset", legend: "Autre adresse", visibleWhen: { field: "delivery", equals: "other" }, fields: [
        { type: "field", inputType: "text", name: "street", label: "Rue", autocomplete: "street-address" },
        { type: "field", inputType: "text", name: "city", label: "Ville", autocomplete: "address-level2" }
      ] }
    ]
  },
  fill: {
    name: "Remplissage",
    fields: [
      { type: "field", inputType: "text", name: "givenName", label: "Prénom", autocomplete: "given-name", help: "Le bouton recopie un dossier déjà enregistré." },
      { type: "field", inputType: "text", name: "familyName", label: "Nom", autocomplete: "family-name" },
      { type: "field", inputType: "email", name: "email", label: "E-mail", autocomplete: "email" },
      { type: "field", inputType: "checkbox", name: "newsletter", label: "Informations", checkboxLabel: "Recevoir les nouvelles" },
      { type: "repeater", name: "lines", label: "Lignes", minItems: 0, addLabel: "Ajouter une ligne", removeLabel: "Supprimer cette ligne", form: { fields: [
        { type: "field", inputType: "text", name: "label", label: "Libellé" }
      ] } },
      { type: "field", inputType: "button", name: "fill", label: "Remplir", hideLabel: true, value: "Remplir l’exemple" }
    ]
  },
  "same-as": {
    name: "Confirmation",
    fields: [
      { type: "field", inputType: "password", name: "password", label: "Mot de passe", required: true, minLength: 8, autocomplete: "new-password", help: "Au moins 8 caractères." },
      { type: "field", inputType: "password", name: "confirm", label: "Confirmation", required: true, sameAs: "password", autocomplete: "new-password", help: "Doit être identique au mot de passe." }
    ]
  },
  copy: {
    name: "Copie",
    fields: [
      { type: "field", inputType: "text", name: "billing", label: "Facturation", autocomplete: "street-address", help: "Saisissez l’adresse de facturation." },
      { type: "field", inputType: "checkbox", name: "sameAddress", label: "Livraison", checkboxLabel: "Utiliser la même adresse", copy: { from: "billing", to: "shipping" }, help: "La livraison suit la facturation tant que la case est cochée." },
      { type: "field", inputType: "text", name: "shipping", label: "Livraison", autocomplete: "street-address" }
    ]
  },
  reorder: {
    name: "Réordonnancement",
    fields: [
      { type: "repeater", name: "lines", label: "Lignes", minItems: 2, addLabel: "Ajouter une ligne", removeLabel: "Supprimer cette ligne", form: { fields: [
        { type: "field", inputType: "text", name: "label", label: "Libellé", help: "Montez ou descendez la ligne." }
      ] } }
    ]
  },
  autocomplete: {
    name: "Autocomplétion",
    fields: [
      { type: "field", inputType: "text", name: "givenName", label: "Prénom", autocomplete: "given-name", help: "Le navigateur peut proposer le prénom enregistré." },
      { type: "field", inputType: "text", name: "familyName", label: "Nom", autocomplete: "family-name" },
      { type: "field", inputType: "email", name: "email", label: "E-mail", autocomplete: "email" },
      { type: "field", inputType: "tel", name: "phone", label: "Téléphone", format: "phone", autocomplete: "tel" },
      { type: "field", inputType: "text", name: "street", label: "Rue", autocomplete: "street-address" },
      { type: "field", inputType: "password", name: "password", label: "Mot de passe", autocomplete: "new-password" }
    ]
  },
  labels: {
    name: "Textes",
    labels: {
      search: "Search",
      searchCountry: "Search a country",
      countryPlaceholder: "Country, FR or +33",
      searchAddress: "Search an address",
      moveUp: "Up",
      moveDown: "Down"
    },
    fields: [
      { type: "field", inputType: "tel", name: "phone", label: "Téléphone", format: "phone", help: "Le pays se cherche avec le texte remplacé." },
      { type: "field", inputType: "selectapi", name: "city", label: "Ville", search: true, url: "https://dummyjson.com/users?limit=5", listPath: "response.users", valuePath: "id", displayPath: "firstName", help: "Le champ de recherche du panneau utilise le même texte." },
      { type: "field", inputType: "address", name: "address", label: "Adresse", url: "https://photon.komoot.io/api", help: "Le placeholder de l’adresse est remplacé." },
      { type: "repeater", name: "lines", label: "Lignes", minItems: 1, addLabel: "Add", removeLabel: "Remove", form: { fields: [
        { type: "field", inputType: "text", name: "label", label: "Libellé" }
      ] } }
    ]
  },
  behaviors: {
    name: "Tous les comportements",
    fields: [
      { type: "separator", label: "Affichage conditionnel" },
      { type: "field", inputType: "checkbox", name: "other", label: "Précision", checkboxLabel: "Je veux préciser" },
      { type: "field", inputType: "text", name: "detail", label: "Précisez", required: true, visibleWhen: { field: "other", equals: true } },
      { type: "field", inputType: "select", name: "delivery", label: "Livraison", options: [
        { value: "same", label: "Identique à la facturation" },
        { value: "other", label: "Une autre adresse" }
      ] },
      { type: "fieldset", legend: "Autre adresse", visibleWhen: { field: "delivery", equals: "other" }, fields: [
        { type: "field", inputType: "text", name: "deliveryStreet", label: "Rue", autocomplete: "street-address" }
      ] },
      { type: "separator", label: "Confirmation" },
      { type: "field", inputType: "password", name: "password", label: "Mot de passe", required: true, minLength: 8, autocomplete: "new-password" },
      { type: "field", inputType: "password", name: "confirm", label: "Confirmation", required: true, sameAs: "password", autocomplete: "new-password" },
      { type: "separator", label: "Copie" },
      { type: "field", inputType: "text", name: "billing", label: "Facturation", autocomplete: "street-address" },
      { type: "field", inputType: "checkbox", name: "sameAddress", label: "Livraison", checkboxLabel: "Utiliser la même adresse", copy: { from: "billing", to: "shipping" } },
      { type: "field", inputType: "text", name: "shipping", label: "Livraison", autocomplete: "street-address" },
      { type: "separator", label: "Ordre" },
      { type: "repeater", name: "lines", label: "Lignes", minItems: 2, addLabel: "Ajouter une ligne", removeLabel: "Supprimer cette ligne", form: { fields: [
        { type: "field", inputType: "text", name: "label", label: "Libellé" }
      ] } },
      { type: "separator", label: "Autocomplétion" },
      { type: "field", inputType: "text", name: "givenName", label: "Prénom", autocomplete: "given-name" },
      { type: "field", inputType: "email", name: "email", label: "E-mail", autocomplete: "email" },
      { type: "field", inputType: "tel", name: "phone", label: "Téléphone", format: "phone", autocomplete: "tel" },
      { type: "field", inputType: "button", name: "fill", label: "Remplir", hideLabel: true, value: "Remplir l’exemple" }
    ]
  }
};

const helpByType = {
  text: "Texte libre, sans format imposé.",
  email: "Adresse au format nom@exemple.fr.",
  password: "Au moins 8 caractères.",
  search: "Filtre les résultats au fil de la frappe.",
  tel: "Numéro joignable, indicatif facultatif.",
  url: "Adresse commençant par https://.",
  number: "Valeur numérique.",
  range: "Faites glisser le curseur.",
  date: "Jour, mois et année.",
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

function fillHelp(node) {
  if (!node || typeof node !== "object") return;
  if (node.type === "field" && !node.help) {
    node.help = node.repeatable
      ? "Ajoutez une valeur à la fois."
      : (helpByType[node.inputType] || "Information complémentaire.");
  }
  for (const child of node.fields || []) fillHelp(child);
  for (const child of node.form?.fields || []) fillHelp(child);
}

for (const preset of Object.values(globalThis.JSDynamicFormPresets)) {
  for (const node of preset.fields || []) fillHelp(node);
}
