/**
 * Push notification texts. They can appear on a locked screen: always
 * generic — never the content of a message, a name, an e-mail, a repository
 * name, a client, a token or a private URL. Destinations are fixed admin paths
 * (the Service Worker also restricts them to /admin).
 */
const plural = (count, one, many) => (count > 1 ? many.replace("{n}", count) : one);

export const PUSH_EVENTS = {
  "message.new": {
    category: "messages",
    tag: "messages",
    urgency: "normal",
    ttl: 24 * 3600,
    build: ({ count = 1 } = {}) => ({
      body: plural(count, "Un nouveau message est disponible.", "{n} nouveaux messages sont disponibles."),
      url: "/admin/messages?filtre=nouveaux",
    }),
  },
  "github.projects": {
    category: "github",
    tag: "github-projects",
    urgency: "normal",
    ttl: 3 * 24 * 3600,
    build: ({ count = 1 } = {}) => ({
      body: plural(count, "Un nouveau projet GitHub a été détecté.", "{n} nouveaux projets GitHub ont été détectés."),
      url: "/admin/projets?vue=detectes",
    }),
  },
  "github.collaborations": {
    category: "github",
    tag: "github-collaborations",
    urgency: "normal",
    ttl: 3 * 24 * 3600,
    build: ({ count = 1 } = {}) => ({
      body: plural(count, "Une nouvelle collaboration GitHub a été détectée.", "{n} nouvelles collaborations GitHub ont été détectées."),
      url: "/admin/projets?vue=detectes",
    }),
  },
  "github.sync_issue": {
    category: "github",
    tag: "github-sync",
    urgency: "normal",
    ttl: 24 * 3600,
    build: () => ({ body: "Une synchronisation nécessite votre attention.", url: "/admin/parametres#github" }),
  },
  "github.account": {
    category: "github",
    tag: "github-account",
    urgency: "high",
    ttl: 3 * 24 * 3600,
    build: () => ({ body: "La connexion GitHub doit être renouvelée.", url: "/admin/parametres#github" }),
  },
  "admin.failure": {
    category: "admin",
    tag: "admin",
    urgency: "high",
    ttl: 24 * 3600,
    build: () => ({ body: "Une opération importante a échoué et nécessite votre intervention.", url: "/admin" }),
  },
  test: {
    category: null,
    tag: "test",
    urgency: "normal",
    ttl: 600,
    build: () => ({ body: "Notification de test : PS Admin peut vous prévenir sur cet appareil.", url: "/admin/parametres#notifications" }),
  },
};

/** Payload sent to the Service Worker (pure). */
export function buildPayload(event, data = {}, badge) {
  const spec = PUSH_EVENTS[event];
  if (!spec) throw new Error(`Unknown push event: ${event}`);
  const { body, url } = spec.build(data);
  return {
    title: "PS Admin",
    body,
    url,
    tag: spec.tag,
    // Same tag: the new notification replaces the previous one (grouping) and alerts again.
    renotify: true,
    ...(typeof badge === "number" ? { badge } : {}),
  };
}
