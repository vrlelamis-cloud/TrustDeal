// Refuse un secret dans le code. Sans argument : fichiers prêts à être enregistrés. --all : tout le projet et tout l'historique Git.
import { execFileSync } from "node:child_process";
const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 2 ** 28 });
const all = process.argv.includes("--all");
const RULES = [
  ["clé d'API", /\b(?:sk|pk|rk)[-_](?:live|test|proj|ant)[-_][A-Za-z0-9_-]{6,}/], ["clé GitHub", /\bgh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}/],
  ["clé privée", /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/], ["clé AWS", /\bAKIA[0-9A-Z]{16}\b/], ["jeton JWT", /\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/],
  ["clé Supabase", /\bsb_secret_[A-Za-z0-9_-]{10,}/], ["mot de passe de base", /postgres(?:ql)?:\/\/[^\s:"'`]+:[^\s@"'`]{8,}@(?!localhost|127\.0\.0\.1)/],
];
// Valeurs inventées, utilisées par les tests
const FAKE = /un-mot-de-passe-long-123|mot-de-passe-local/;
const FILES = /(^|\/)(\.env(?!\.example$)[^/]*|[^/]+\.(pem|key|p12)|[^/]*dump[^/]*\.sql)$/;
const found = [];
const names = all ? [...git("ls-files").split("\n"), ...git("log", "--all", "--name-only", "--format=").split("\n")] : git("diff", "--cached", "--name-only", "--diff-filter=ACM").split("\n");
for (const f of new Set(names)) if (FILES.test(f)) found.push(`fichier interdit : ${f}`);
let file = "";
for (const line of (all ? git("log", "--all", "-p", "--no-color") : git("diff", "--cached", "--no-color")).split("\n")) {
  if (line.startsWith("+++ ")) file = line.slice(6);
  else if (line.startsWith("+") && !FAKE.test(line)) for (const [name, re] of RULES) if (re.test(line)) found.push(`${name} dans ${file}`);
}
if (found.length) { console.error("Secret détecté, enregistrement refusé :\n- " + [...new Set(found)].join("\n- ")); process.exit(1); }
console.log(all ? "Aucun secret dans le projet ni dans l'historique." : "Aucun secret dans cet enregistrement.");
