/**
 * README processing. A README is untrusted data written by anyone: it is
 * reduced to plain text, never rendered as HTML, never executed and never
 * interpreted as instructions. Only a short excerpt and a feature list are kept.
 */

const MAX_INPUT = 200_000;
const SKIP_SECTIONS =
  /^(install|installation|getting started|setup|set up|usage|prérequis|prerequisites|requirements|development|développement|deploy|déploiement|deployment|contributing|contribution|license|licence|scripts|commands|commandes|environment|variables d'environnement|env|tests?|testing|faq|support|credits|crédits|authors?|auteurs?|changelog|table of contents|sommaire|roadmap|todo|démarrage|lancement|lancer le projet|configuration)\b/i;
const FEATURE_SECTIONS = /^(features?|fonctionnalités?|fonctionnalites|key features|what it does|highlights|points clés|modules)\b/i;
export const SENSITIVE =
  /(\b(?:\d{1,3}\.){3}\d{1,3}\b|localhost|127\.0\.0\.1|\.internal\b|\.local\b|intranet\.|password|mot de passe|secret|api[_-]?key|token|bearer|BEGIN [A-Z ]*PRIVATE KEY)/i;

/** Strips Markdown/HTML to plain text, line by line (headings keep a "#" marker). */
export function markdownToPlainLines(markdown) {
  let text = String(markdown ?? "").slice(0, MAX_INPUT).replace(/\r\n?/g, "\n");
  text = text.replace(/```[\s\S]*?```/g, "\n").replace(/~~~[\s\S]*?~~~/g, "\n"); // code blocks
  text = text.replace(/<!--[\s\S]*?-->/g, ""); // comments
  text = text.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ""); // never keep scripts
  text = text.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li|h\d)>/gi, "\n");
  text = text.replace(/<[^>]+>/g, ""); // remaining HTML tags
  text = text.replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, ""); // linked badges
  text = text.replace(/!\[[^\]]*\]\([^)]*\)/g, ""); // images
  text = text.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1"); // links -> label
  text = text.replace(/\[([^\]]+)\]\[[^\]]*\]/g, "$1");
  text = text.replace(/^\s*\[[^\]]+\]:\s*\S+.*$/gm, ""); // reference definitions
  text = text.replace(/`([^`]+)`/g, "$1");
  text = text.replace(/(\*\*|__)(.*?)\1/g, "$2").replace(/(\*|_)(\S.*?\S|\S)\1/g, "$2");
  text = text.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  return text.split("\n").map((line) => line.replace(/\s+$/g, ""));
}

const isHeading = (line) => /^\s{0,3}#{1,6}\s+/.test(line);
const headingText = (line) => line.replace(/^\s{0,3}#{1,6}\s+/, "").replace(/[#:]+\s*$/, "").replace(/^[^\p{L}\p{N}]+/u, "").trim();
const isBullet = (line) => /^\s*([-*+]|\d+[.)])\s+/.test(line);
const bulletText = (line) => line.replace(/^\s*([-*+]|\d+[.)])\s+/, "").replace(/^\[[ xX]\]\s*/, "").trim();
const isTableOrRule = (line) => /^\s*(\||-{3,}|={3,}|\*{3,})/.test(line);

function cleanSentence(text, max) {
  const value = text.replace(/\s+/g, " ").replace(/^[^\p{L}\p{N}]+/u, "").trim();
  if (!value || SENSITIVE.test(value)) return "";
  return value.length > max ? `${value.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : value;
}

/**
 * @returns {{ excerpt: string|null, features: string[], language: "fr"|"en"|null }}
 */
export function extractReadme(markdown, { maxExcerpt = 600, maxFeatures = 8 } = {}) {
  const lines = markdownToPlainLines(markdown);
  const paragraphs = [];
  const features = [];
  let section = null; // "skip" | "features" | null
  let buffer = [];
  let seenTitle = false;

  const flush = () => {
    if (buffer.length) {
      const paragraph = buffer.join(" ").trim();
      if (paragraph.length >= 25 && /[.!?…:]$|\p{L}/u.test(paragraph)) paragraphs.push(paragraph);
    }
    buffer = [];
  };

  for (const line of lines) {
    if (isHeading(line)) {
      flush();
      const title = headingText(line);
      if (!seenTitle) seenTitle = true;
      section = SKIP_SECTIONS.test(title) ? "skip" : FEATURE_SECTIONS.test(title) ? "features" : null;
      continue;
    }
    if (section === "skip") continue;
    if (!line.trim() || isTableOrRule(line)) {
      flush();
      continue;
    }
    if (isBullet(line)) {
      flush();
      if (section === "features" && features.length < maxFeatures) {
        const feature = cleanSentence(bulletText(line), 120);
        if (feature.length >= 4) features.push(feature);
      }
      continue;
    }
    if (/^\s*[$>]/.test(line)) continue; // shell prompts, quotes of commands
    buffer.push(line.trim());
  }
  flush();

  const excerptParts = [];
  for (const paragraph of paragraphs) {
    const sentence = cleanSentence(paragraph, maxExcerpt);
    if (!sentence) continue;
    excerptParts.push(sentence);
    if (excerptParts.join(" ").length >= 280) break;
  }
  const excerpt = excerptParts.join(" ").slice(0, maxExcerpt).trim() || null;
  return { excerpt, features: [...new Set(features)], language: detectLanguage([excerpt, ...features].join(" ")) };
}

const FR_WORDS = /\b(le|la|les|des|une|est|pour|avec|dans|qui|sur|et|du|au|aux|ce|cette|gestion|permet|plateforme|application)\b/gi;
const EN_WORDS = /\b(the|and|for|with|this|that|is|are|to|of|in|on|an|which|allows|platform|app|management)\b/gi;

/** Rough FR/EN detection, enough to place a text in the right language field. */
export function detectLanguage(text) {
  const value = String(text ?? "");
  if (value.trim().length < 15) return null;
  const fr = (value.match(FR_WORDS) ?? []).length + (value.match(/[éèêàçù]/g) ?? []).length * 0.5;
  const en = (value.match(EN_WORDS) ?? []).length;
  if (fr === 0 && en === 0) return null;
  return fr >= en ? "fr" : "en";
}
