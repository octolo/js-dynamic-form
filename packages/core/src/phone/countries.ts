import { foldText } from "../text.ts";

// ISO 3166-1 alpha-2 territories and their E.164 calling codes.
// `trunk` is the national prefix stripped before the subscriber number.
// It stays empty when the country has no trunk prefix, or when that prefix
// remains part of the international number (Italy and the Vatican).

export interface PhoneCountry {
  iso: string;
  dial: string;
  name: string;
  trunk: string;
}

const RAW = `
AD|376|Andorre|
AE|971|Émirats arabes unis|0
AF|93|Afghanistan|0
AG|1|Antigua-et-Barbuda|
AI|1|Anguilla|
AL|355|Albanie|0
AM|374|Arménie|0
AO|244|Angola|
AR|54|Argentine|0
AS|1|Samoa américaines|
AT|43|Autriche|0
AU|61|Australie|0
AW|297|Aruba|
AX|358|Åland|0
AZ|994|Azerbaïdjan|0
BA|387|Bosnie-Herzégovine|0
BB|1|Barbade|
BD|880|Bangladesh|0
BE|32|Belgique|0
BF|226|Burkina Faso|
BG|359|Bulgarie|0
BH|973|Bahreïn|
BI|257|Burundi|
BJ|229|Bénin|
BL|590|Saint-Barthélemy|0
BM|1|Bermudes|
BN|673|Brunei|
BO|591|Bolivie|
BQ|599|Pays-Bas caribéens|
BR|55|Brésil|0
BS|1|Bahamas|
BT|975|Bhoutan|
BW|267|Botswana|
BY|375|Biélorussie|80
BZ|501|Belize|
CA|1|Canada|
CC|61|Îles Cocos|0
CD|243|Congo-Kinshasa|0
CF|236|République centrafricaine|
CG|242|Congo-Brazzaville|
CH|41|Suisse|0
CI|225|Côte d'Ivoire|
CK|682|Îles Cook|
CL|56|Chili|
CM|237|Cameroun|
CN|86|Chine|0
CO|57|Colombie|0
CR|506|Costa Rica|
CU|53|Cuba|0
CV|238|Cap-Vert|
CW|599|Curaçao|
CX|61|Île Christmas|0
CY|357|Chypre|
CZ|420|Tchéquie|
DE|49|Allemagne|0
DJ|253|Djibouti|
DK|45|Danemark|
DM|1|Dominique|
DO|1|République dominicaine|
DZ|213|Algérie|0
EC|593|Équateur|0
EE|372|Estonie|
EG|20|Égypte|0
EH|212|Sahara occidental|0
ER|291|Érythrée|0
ES|34|Espagne|
ET|251|Éthiopie|0
FI|358|Finlande|0
FJ|679|Fidji|
FK|500|Malouines|
FM|691|Micronésie|
FO|298|Îles Féroé|
FR|33|France|0
GA|241|Gabon|
GB|44|Royaume-Uni|0
GD|1|Grenade|
GE|995|Géorgie|0
GF|594|Guyane|0
GG|44|Guernesey|0
GH|233|Ghana|0
GI|350|Gibraltar|
GL|299|Groenland|
GM|220|Gambie|
GN|224|Guinée|
GP|590|Guadeloupe|0
GQ|240|Guinée équatoriale|
GR|30|Grèce|0
GT|502|Guatemala|
GU|1|Guam|
GW|245|Guinée-Bissau|
GY|592|Guyana|
HK|852|Hong Kong|
HN|504|Honduras|
HR|385|Croatie|0
HT|509|Haïti|
HU|36|Hongrie|06
ID|62|Indonésie|0
IE|353|Irlande|0
IL|972|Israël|0
IM|44|Île de Man|0
IN|91|Inde|0
IO|246|Territoire britannique de l'océan Indien|
IQ|964|Irak|0
IR|98|Iran|0
IS|354|Islande|
IT|39|Italie|
JE|44|Jersey|0
JM|1|Jamaïque|
JO|962|Jordanie|0
JP|81|Japon|0
KE|254|Kenya|0
KG|996|Kirghizistan|0
KH|855|Cambodge|0
KI|686|Kiribati|
KM|269|Comores|
KN|1|Saint-Kitts-et-Nevis|
KP|850|Corée du Nord|
KR|82|Corée du Sud|0
KW|965|Koweït|
KY|1|Îles Caïmans|
KZ|7|Kazakhstan|8
LA|856|Laos|0
LB|961|Liban|0
LC|1|Sainte-Lucie|
LI|423|Liechtenstein|
LK|94|Sri Lanka|0
LR|231|Liberia|0
LS|266|Lesotho|
LT|370|Lituanie|8
LU|352|Luxembourg|
LV|371|Lettonie|
LY|218|Libye|0
MA|212|Maroc|0
MC|377|Monaco|
MD|373|Moldavie|0
ME|382|Monténégro|0
MF|590|Saint-Martin|0
MG|261|Madagascar|0
MH|692|Îles Marshall|
MK|389|Macédoine du Nord|0
ML|223|Mali|
MM|95|Myanmar|0
MN|976|Mongolie|0
MO|853|Macao|
MP|1|Îles Mariannes du Nord|
MQ|596|Martinique|0
MR|222|Mauritanie|
MS|1|Montserrat|
MT|356|Malte|
MU|230|Maurice|
MV|960|Maldives|
MW|265|Malawi|
MX|52|Mexique|0
MY|60|Malaisie|0
MZ|258|Mozambique|
NA|264|Namibie|0
NC|687|Nouvelle-Calédonie|
NE|227|Niger|
NF|672|Île Norfolk|
NG|234|Nigeria|0
NI|505|Nicaragua|
NL|31|Pays-Bas|0
NO|47|Norvège|
NP|977|Népal|0
NR|674|Nauru|
NU|683|Niue|
NZ|64|Nouvelle-Zélande|0
OM|968|Oman|
PA|507|Panama|
PE|51|Pérou|0
PF|689|Polynésie française|
PG|675|Papouasie-Nouvelle-Guinée|
PH|63|Philippines|0
PK|92|Pakistan|0
PL|48|Pologne|
PM|508|Saint-Pierre-et-Miquelon|
PN|64|Pitcairn|0
PR|1|Porto Rico|
PS|970|Palestine|0
PT|351|Portugal|
PW|680|Palaos|
PY|595|Paraguay|0
QA|974|Qatar|
RE|262|La Réunion|0
RO|40|Roumanie|0
RS|381|Serbie|0
RU|7|Russie|8
RW|250|Rwanda|
SA|966|Arabie saoudite|0
SB|677|Îles Salomon|
SC|248|Seychelles|
SD|249|Soudan|0
SE|46|Suède|0
SG|65|Singapour|
SH|290|Sainte-Hélène|
SI|386|Slovénie|0
SJ|47|Svalbard et Jan Mayen|
SK|421|Slovaquie|
SL|232|Sierra Leone|0
SM|378|Saint-Marin|
SN|221|Sénégal|
SO|252|Somalie|
SR|597|Suriname|
SS|211|Soudan du Sud|0
ST|239|Sao Tomé-et-Principe|
SV|503|Salvador|
SX|1|Saint-Martin (Pays-Bas)|
SY|963|Syrie|0
SZ|268|Eswatini|
TC|1|Îles Turques-et-Caïques|
TD|235|Tchad|
TG|228|Togo|
TH|66|Thaïlande|0
TJ|992|Tadjikistan|
TK|690|Tokelau|
TL|670|Timor oriental|
TM|993|Turkménistan|
TN|216|Tunisie|
TO|676|Tonga|
TR|90|Turquie|0
TT|1|Trinité-et-Tobago|
TV|688|Tuvalu|
TW|886|Taïwan|0
TZ|255|Tanzanie|0
UA|380|Ukraine|0
UG|256|Ouganda|0
US|1|États-Unis|
UY|598|Uruguay|0
UZ|998|Ouzbékistan|
VA|39|Vatican|
VC|1|Saint-Vincent-et-les-Grenadines|
VE|58|Venezuela|0
VG|1|Îles Vierges britanniques|
VI|1|Îles Vierges des États-Unis|
VN|84|Viêt Nam|0
VU|678|Vanuatu|
WF|681|Wallis-et-Futuna|
WS|685|Samoa|
XK|383|Kosovo|0
YE|967|Yémen|0
YT|262|Mayotte|0
ZA|27|Afrique du Sud|0
ZM|260|Zambie|0
ZW|263|Zimbabwe|0
`;

const MAIN = new Set(["US", "RU", "GB", "AU", "FI", "IT", "MA", "RE", "GP", "CW", "NO", "NZ"]);

function loadCountries(): PhoneCountry[] {
  const countries: PhoneCountry[] = [];
  const seen = new Set<string>();
  for (const line of RAW.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const [iso = "", dial = "", name = "", trunk = ""] = trimmed.split("|");
    if (!/^[A-Z]{2}$/.test(iso) || !/^\d{1,3}$/.test(dial) || !name) {
      throw new TypeError(`Invalid phone country ${iso}`);
    }
    if (seen.has(iso)) throw new TypeError(`Duplicate phone country ${iso}`);
    seen.add(iso);
    countries.push({ iso, dial, name, trunk });
  }
  if (!seen.has("FR")) throw new TypeError("Missing phone country FR");
  countries.sort((left, right) => left.name.localeCompare(right.name, "fr"));
  return countries;
}

export const phoneCountries: readonly PhoneCountry[] = loadCountries();

const BY_ISO = new Map(phoneCountries.map(country => [country.iso, country]));

export function countryByIso(value: string | undefined): PhoneCountry | undefined {
  if (!value) return undefined;
  const iso = value.trim().toUpperCase();
  return BY_ISO.get(iso === "UK" ? "GB" : iso);
}

export function defaultPhoneCountry(): PhoneCountry {
  const country = BY_ISO.get("FR");
  if (!country) throw new TypeError("Missing phone country FR");
  return country;
}

export function countryMatches(country: PhoneCountry, query: string): boolean {
  const folded = foldText(query.trim());
  if (!folded) return true;
  const dial = folded.replace(/^\+/, "");
  if (country.iso === "GB" && (folded === "uk" || folded === "angleterre")) return true;
  return foldText(country.name).includes(folded)
    || country.iso.toLocaleLowerCase("fr").includes(folded)
    || country.dial.startsWith(dial);
}

/** The countries of `codes`, in that order. Without any code, every country. */
export function offeredCountries(codes: readonly string[] | undefined): readonly PhoneCountry[] {
  if (!codes?.length) return phoneCountries;
  const offered = codes.map(code => {
    const country = countryByIso(code);
    if (!country) throw new TypeError(`Unknown phone country ${code}`);
    return country;
  });
  return [...new Set(offered)];
}

function matchCountry(digits: string, preferred: PhoneCountry | undefined, offered: readonly PhoneCountry[]): PhoneCountry | undefined {
  for (let length = Math.min(3, digits.length); length >= 1; length -= 1) {
    const prefix = digits.slice(0, length);
    const matches = offered.filter(country => country.dial === prefix);
    if (!matches.length) continue;
    if (preferred && matches.some(country => country.iso === preferred.iso)) return preferred;
    return matches.find(country => MAIN.has(country.iso)) ?? matches[0];
  }
  return undefined;
}

export interface PhoneParts {
  country: PhoneCountry;
  nsn: string;
  pending: string;
}

const E164_MAX = 15;

function stripTrunk(country: PhoneCountry, nsn: string): string {
  if (country.trunk && nsn.startsWith(country.trunk)) return nsn.slice(country.trunk.length);
  return nsn;
}

export function parsePhone(text: string, selected: PhoneCountry, offered: readonly PhoneCountry[] = phoneCountries): PhoneParts {
  const compact = text.replace(/[\s()./-]/g, "");
  if (compact.startsWith("+") || compact.startsWith("00")) {
    const digits = compact.replace(/^\+/, "").replace(/^00/, "").replace(/\D/g, "");
    const country = matchCountry(digits, selected, offered);
    if (!country) return { country: selected, nsn: "", pending: digits };
    return { country, nsn: stripTrunk(country, digits.slice(country.dial.length)), pending: "" };
  }
  let digits = compact.replace(/\D/g, "");
  if (selected.dial === "1" && digits.startsWith("011") && digits.length > 3) {
    return parsePhone(`+${digits.slice(3)}`, selected, offered);
  }
  digits = stripTrunk(selected, digits);
  return { country: selected, nsn: digits, pending: "" };
}

export function formatNational(nsn: string, dial: string): string {
  if (!nsn) return "";
  if (dial === "1" && nsn.length === 10) return `${nsn.slice(0, 3)} ${nsn.slice(3, 6)} ${nsn.slice(6)}`;
  const parts: string[] = [];
  let index = nsn.length;
  while (index > 0) {
    const start = Math.max(0, index - 2);
    parts.unshift(nsn.slice(start, index));
    index = start;
  }
  return parts.join(" ");
}

export function phoneDisplay(parts: PhoneParts): string {
  if (parts.pending) return `+${parts.pending}`;
  return formatNational(parts.nsn, parts.country.dial);
}

export function phoneCanonical(parts: PhoneParts): string {
  if (parts.pending || !parts.nsn) return "";
  return `+${parts.country.dial}${parts.nsn}`;
}

export function phoneValidity(parts: PhoneParts): string {
  if (parts.pending) return matchCountry(parts.pending, undefined, phoneCountries) ? "Ce pays n’est pas proposé." : "Indicatif pays incomplet.";
  if (!parts.nsn) return "";
  const length = parts.country.dial.length + parts.nsn.length;
  if (length > E164_MAX || parts.nsn.length < 4) return "Le numéro ne respecte pas le format E.164.";
  return "";
}
