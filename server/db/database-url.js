/**
 * pg (pg-connection-string v2) traite déjà `sslmode=prefer|require|verify-ca`
 * comme `verify-full`, mais l'annonce par un avertissement à chaque démarrage :
 * ces modes reprendront le sens libpq, plus faible, dans pg v9. La valeur est
 * donc rendue explicite ici, sans modifier les variables gérées par
 * l'intégration Neon sur Vercel. Comportement identique, sécurité conservée.
 */
const IMPLICIT_VERIFY_FULL = new Set(["prefer", "require", "verify-ca"]);

export function withExplicitSslMode(connectionString) {
  if (!connectionString) return connectionString;
  let url;
  try {
    url = new URL(connectionString);
  } catch {
    return connectionString;
  }
  const mode = url.searchParams.get("sslmode");
  // uselibpqcompat=true demande déjà la sémantique libpq : ne rien changer.
  if (!mode || !IMPLICIT_VERIFY_FULL.has(mode) || url.searchParams.get("uselibpqcompat") === "true") {
    return connectionString;
  }
  url.searchParams.set("sslmode", "verify-full");
  return url.toString();
}
