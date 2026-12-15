/**
 * Registry of event themes (lot 4). The admin picks data among these options;
 * it never enters CSS or JavaScript. Adding a theme = adding an entry here
 * (and, for a new visual engine, a component in features/appearance/components).
 *
 * A theme may change: the accent palette (among contrast-checked palettes), a
 * decorative engine (particles / pattern), a small logo badge and a short
 * translated message. It never changes navigation, typography or project texts.
 */

/** Accent palettes allowed on the dark site background (contrast checked by tests). */
export const PALETTES = Object.freeze({
  identity: { label: "Identité (bleu)", accent: "#2563eb", accentLight: "#7cb2ff" },
  gold: { label: "Or doux", accent: "#a16207", accentLight: "#f4c75b" },
  pine: { label: "Vert sapin", accent: "#15803d", accentLight: "#6ee7a8" },
  berry: { label: "Rouge baie", accent: "#b91c1c", accentLight: "#fca5a5" },
  blossom: { label: "Lilas", accent: "#9333ea", accentLight: "#e3b5ff" },
  lagoon: { label: "Lagune", accent: "#0f766e", accentLight: "#7ee0d3" },
});

/** Registered visual engines. "continuous" ones get a pause/hide control. */
export const ENGINES = Object.freeze({
  none: { label: "Aucun décor animé", continuous: false },
  snow: { label: "Neige légère", continuous: true },
  confetti: { label: "Confettis brefs (≈ 3 s, une fois)", continuous: false },
  petals: { label: "Pétales et motifs doux", continuous: true },
  sparkles: { label: "Éclats lumineux discrets", continuous: true },
});

/** Original SVG badges shown next to the logo (allowed "media"). */
export const BADGES = Object.freeze({
  none: { label: "Aucun" },
  star: { label: "Étoile" },
  snowflake: { label: "Flocon" },
  spark: { label: "Étincelle" },
  egg: { label: "Œuf décoré" },
  flower: { label: "Fleur" },
});

export const INTENSITIES = Object.freeze({
  subtle: { label: "Discrète", density: 0.5 },
  normal: { label: "Normale", density: 1 },
  festive: { label: "Festive", density: 1.5 },
});

/** Decor zones the admin can switch off one by one. */
export const SCOPES = Object.freeze({
  banner: "Message bref sous la navigation",
  logo: "Badge à côté du logo",
  particles: "Décor animé (particules)",
  pattern: "Motif de fond et séparateurs",
  edition: "Mise en scène saisonnière de l’accueil (premier écran, projet à la une)",
});

/** Zones absent from a stored event (saved before a zone existed) are on. */
export const DEFAULT_SCOPE = Object.freeze({ banner: true, logo: true, particles: true, pattern: true, edition: true });

/**
 * Seasonal editions (refonte des éditions saisonnières): how the home is
 * composed, not only coloured. Components read these keys to choose the
 * surfaces, the hero composition, the portrait treatment and the staging of
 * the projects; texts, links, CTAs, data and semantics stay shared.
 * - surface: tone of the hero and of the first project block
 * - hero: composition of the first screen
 * - portrait: treatment of the real portrait
 * - showcase: staging of the featured project and of the product preview
 */
export const EDITIONS = Object.freeze({
  atelier: { label: "Atelier éclairé", surface: "night", hero: "atelier", portrait: "lit-frame", showcase: "spotlight" },
  aube: { label: "Aube ouverte", surface: "dawn", hero: "arch", portrait: "arch", showcase: "opening" },
  chapitre: { label: "Nouveau chapitre", surface: "ink", hero: "chapter", portrait: "cut", showcase: "selection" },
});
export const isEditionKey = (value) => typeof value === "string" && Object.hasOwn(EDITIONS, value);

/**
 * @typedef {{ label: string, description: string, palette: keyof typeof PALETTES, engine: keyof typeof ENGINES,
 *   badge: keyof typeof BADGES, pattern: string | null, message: { fr: string, en: string },
 *   palettes: (keyof typeof PALETTES)[], engines: (keyof typeof ENGINES)[], badges: (keyof typeof BADGES)[],
 *   edition: keyof typeof EDITIONS | null }} ThemeDefinition
 */

/** @type {Readonly<Record<string, ThemeDefinition>>} */
export const THEMES = Object.freeze({
  normal: {
    label: "Normal",
    description: "Identité actuelle, sans décor événementiel.",
    palette: "identity",
    engine: "none",
    badge: "none",
    pattern: null,
    message: { fr: "", en: "" },
    palettes: ["identity"],
    engines: ["none"],
    badges: ["none"],
    edition: null,
  },
  christmas: {
    label: "Noël",
    description: "Atelier éclairé : scène nocturne, portrait dans un cadre lumineux, projet à la une mis en lumière. Neige légère optionnelle, jamais devant le contenu.",
    palette: "gold",
    engine: "snow",
    badge: "star",
    pattern: "garland",
    message: { fr: "Belles fêtes de fin d’année", en: "Happy holidays" },
    palettes: ["gold", "pine", "berry", "identity"],
    engines: ["snow", "sparkles", "none"],
    badges: ["star", "snowflake", "none"],
    edition: "atelier",
  },
  "new-year": {
    label: "Nouvel An",
    description: "Nouveau chapitre : composition graphique autour de l’année, portrait découpé, sélection de réalisations. Confettis brefs facultatifs, sans boucle ni son.",
    palette: "gold",
    engine: "confetti",
    badge: "spark",
    pattern: "rays",
    message: { fr: "Très belle année à vous", en: "Wishing you a great year" },
    palettes: ["gold", "identity", "blossom"],
    engines: ["confetti", "sparkles", "none"],
    badges: ["spark", "star", "none"],
    edition: "chapitre",
  },
  easter: {
    label: "Pâques",
    description: "Aube ouverte : surfaces ivoire, portrait dans une arche, ouverture sur un produit réel. Décor discret.",
    palette: "lagoon",
    // The arch and the light carry the edition; petals stay an opt-in decor.
    engine: "none",
    badge: "egg",
    pattern: "dots",
    message: { fr: "Joyeuses fêtes de Pâques", en: "Happy Easter" },
    palettes: ["lagoon", "blossom", "pine", "identity"],
    engines: ["none", "petals"],
    badges: ["egg", "flower", "none"],
    edition: "aube",
  },
  valentine: {
    label: "Saint-Valentin",
    description: "Accents chaleureux et pétales discrets, sans cœurs envahissants.",
    palette: "berry",
    engine: "petals",
    badge: "flower",
    pattern: "dots",
    message: { fr: "Belle Saint-Valentin", en: "Happy Valentine’s Day" },
    palettes: ["berry", "blossom", "identity"],
    engines: ["petals", "none"],
    badges: ["flower", "none"],
    edition: null,
  },
  custom: {
    label: "Événement personnalisé",
    description: "Palette, décor, badge et message choisis parmi les options du registre.",
    palette: "identity",
    engine: "sparkles",
    badge: "none",
    pattern: "dots",
    message: { fr: "", en: "" },
    palettes: Object.keys(PALETTES),
    engines: Object.keys(ENGINES),
    badges: Object.keys(BADGES),
    edition: null,
  },
});

export const THEME_KEYS = Object.keys(THEMES);
export const isThemeKey = (value) => typeof value === "string" && Object.hasOwn(THEMES, value);

/**
 * What the public site renders for a decision. Unknown or disallowed options
 * fall back to the theme defaults (an absent asset never breaks the page).
 * @param {string} themeKey
 * @param {{ palette?: string, engine?: string, badge?: string, intensity?: string, scope?: object, messageFr?: string, messageEn?: string } | null} event
 * @param {"fr" | "en"} locale
 */
export function presentTheme(themeKey, event, locale = "fr") {
  const key = isThemeKey(themeKey) ? themeKey : "normal";
  const theme = THEMES[key];
  const options = event?.options && typeof event.options === "object" ? event.options : {};
  const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);
  const palette = pick(options.palette, theme.palettes, theme.palette);
  const engine = pick(options.engine, theme.engines, theme.engine);
  const badge = pick(options.badge, theme.badges, theme.badge);
  const intensity = Object.hasOwn(INTENSITIES, event?.intensity) ? event.intensity : "normal";
  const scope = { ...DEFAULT_SCOPE, ...(event?.scope && typeof event.scope === "object" ? event.scope : {}) };
  for (const zone of Object.keys(scope)) if (!Object.hasOwn(DEFAULT_SCOPE, zone)) delete scope[zone];
  const custom = locale === "en" ? event?.messageEn : event?.messageFr;
  const message = key === "normal" ? "" : (typeof custom === "string" && custom.trim()) || theme.message[locale] || "";
  const edition = key !== "normal" && scope.edition && isEditionKey(theme.edition) ? theme.edition : null;
  return {
    theme: key,
    label: theme.label,
    edition,
    palette,
    colors: PALETTES[palette],
    engine: key === "normal" || !scope.particles ? "none" : engine,
    continuous: ENGINES[key === "normal" || !scope.particles ? "none" : engine].continuous,
    badge: key === "normal" || !scope.logo ? "none" : badge,
    pattern: key === "normal" || !scope.pattern ? null : theme.pattern,
    message: scope.banner ? message.slice(0, 140) : "",
    density: INTENSITIES[intensity].density,
    intensity,
  };
}
