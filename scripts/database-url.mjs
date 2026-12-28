/**
 * Adresse de la base : DATABASE_URL, sinon celle de Netlify Database, sinon celle que l'intégration Supabase installe dans Vercel.
 * direct = connexion de session, nécessaire aux migrations.
 */
export function databaseUrl(direct = false) {
  const e = process.env;
  const raw = e.DATABASE_URL || e.NETLIFY_DB_URL || (direct ? e.POSTGRES_URL_NON_POOLING || e.POSTGRES_URL : e.POSTGRES_URL);
  if (!raw) return undefined;
  const url = new URL(raw);
  // Supabase signe ses certificats avec sa propre autorité, inconnue de Node : la connexion est chiffrée
  // (sslmode=require au sens de libpq) sans vérifier cette autorité.
  if (/\.supabase\.(com|co)$/.test(url.hostname)) {
    url.searchParams.delete("supa");
    url.searchParams.delete("pgbouncer");
    url.searchParams.set("sslmode", "require");
    url.searchParams.set("uselibpqcompat", "true");
  }
  return url.toString();
}
