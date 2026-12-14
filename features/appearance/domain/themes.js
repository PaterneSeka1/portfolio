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
});

export const DEFAULT_SCOPE = Object.freeze({ banner: true, logo: true, particles: true, pattern: true });

/**
 * @typedef {{ label: string, description: string, palette: keyof typeof PALETTES, engine: keyof typeof ENGINES,
 *   badge: keyof typeof BADGES, pattern: string | null, message: { fr: string, en: string },
 *   palettes: (keyof typeof PALETTES)[], engines: (keyof typeof ENGINES)[], badges: (keyof typeof BADGES)[] }} ThemeDefinition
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
  },
  christmas: {
    label: "Noël",
    description: "Touches lumineuses, neige légère optionnelle, jamais devant le contenu.",
    palette: "gold",
    engine: "snow",
    badge: "star",
    pattern: "garland",
    message: { fr: "Belles fêtes de fin d’année", en: "Happy holidays" },
    palettes: ["gold", "pine", "berry", "identity"],
    engines: ["snow", "sparkles", "none"],
    badges: ["star", "snowflake", "none"],
  },
  "new-year": {
    label: "Nouvel An",
    description: "Accent festif et confettis brefs, sans boucle ni son.",
    palette: "gold",
    engine: "confetti",
    badge: "spark",
    pattern: "rays",
    message: { fr: "Très belle année à vous", en: "Wishing you a great year" },
    palettes: ["gold", "identity", "blossom"],
    engines: ["confetti", "sparkles", "none"],
    badges: ["spark", "star", "none"],
  },
  easter: {
    label: "Pâques",
    description: "Accents doux, motifs originaux et petits éléments décoratifs.",
    palette: "lagoon",
    engine: "petals",
    badge: "egg",
    pattern: "dots",
    message: { fr: "Joyeuses fêtes de Pâques", en: "Happy Easter" },
    palettes: ["lagoon", "blossom", "pine", "identity"],
    engines: ["petals", "none"],
    badges: ["egg", "flower", "none"],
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
  return {
    theme: key,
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
