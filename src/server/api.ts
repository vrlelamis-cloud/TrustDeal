import type { ZodType } from "zod";
import type { AdminPermission } from "@/generated/prisma/enums";
import { env } from "@/lib/env";
import { AppError, forbidden, notFound, unauthorized } from "@/lib/errors";
import { LANG_COOKIE, makeT, toLang, type Lang, type T } from "@/lib/i18n";
import { raise, watch } from "./alerts";
import { hmac } from "./crypto";
import { enforce, type Limit } from "./rate-limit";
import { cookieName, readSession, type SessionUser } from "./session";

type Ctx<B, U> = {
  req: Request; user: U; body: B; params: Record<string, string>; query: URLSearchParams;
  lang: Lang; t: T; ip: string; ipHash: string; isMobileClient: boolean;
};
type Options<B> = {
  auth?: boolean; permission?: AdminPermission;
  /** Action sensible : le mot de passe doit avoir été redemandé il y a moins de 10 minutes. */
  confirm?: boolean; body?: ZodType<B>;
  limit?: Limit & { by?: "ip" | "user" }; csrf?: false; maxBytes?: number;
};
type RouteCtx = { params: Promise<Record<string, string | string[] | undefined>> };

export function readCookie(req: Request, name: string): string | undefined {
  for (const part of (req.headers.get("cookie") ?? "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
}

/** X-Forwarded-For n'est cru que derrière un proxy déclaré (TRUST_PROXY) : on prend l'adresse ajoutée par ce proxy. */
function clientIp(req: Request) {
  if (!env().TRUST_PROXY) return "direct";
  const named = env().CLIENT_IP_HEADER;
  if (named) return req.headers.get(named)?.trim() || "inconnu";
  return req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "inconnu";
}

export const json = (data: unknown, init: ResponseInit = {}) => {
  const headers = new Headers(init.headers);
  headers.set("Cache-Control", "no-store");
  return Response.json(data, { ...init, headers });
};

export async function readBody(req: Request, max: number): Promise<Buffer> {
  const tooBig = new AppError(413, "TOO_LARGE", "Le fichier ou le texte est trop lourd.", "The file or text is too large.");
  if (Number(req.headers.get("content-length") ?? 0) > max) throw tooBig;
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = req.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) { await reader.cancel(); throw tooBig; }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

/**
 * Enveloppe commune à toutes les routes : session, droits, CSRF, limite de requêtes,
 * validation Zod et erreurs lisibles.
 */
function wrap<B, U>(opts: Options<B>, handler: (c: Ctx<B, U>) => Promise<unknown>) {
  return async (req: Request, route: RouteCtx): Promise<Response> => {
    // Site web : même règle que les pages (français sauf choix de la personne). Appli mobile : langue du téléphone.
    const mobile = req.headers.get("authorization")?.startsWith("Bearer ");
    let lang: Lang = toLang(readCookie(req, LANG_COOKIE) ?? (mobile ? req.headers.get("accept-language")?.slice(0, 2) : undefined));
    try {
      const bearer = req.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
      const cookie = readCookie(req, cookieName());
      const mutating = !["GET", "HEAD"].includes(req.method);

      // CSRF : cookie SameSite=Lax + origine vérifiée. Une appli mobile (Bearer, sans cookie) n'est pas concernée.
      if (mutating && !bearer && opts.csrf !== false) {
        const origin = req.headers.get("origin");
        const isApp = req.headers.get("x-client") === "mobile" && !cookie;
        if (!isApp && origin !== new URL(env().APP_URL).origin)
          throw new AppError(403, "BAD_ORIGIN", "Requête refusée : elle ne vient pas de TrustDeal.", "Request refused: it did not come from TrustDeal.");
      }

      const user = await readSession(bearer ?? cookie);
      if (opts.auth && !user) throw unauthorized();
      if (opts.permission && (user?.role !== "ADMIN" || !user.permissions.includes(opts.permission))) throw forbidden();

      if (opts.confirm && !(user?.confirmedAt && Date.now() - user.confirmedAt.getTime() < 600_000))
        throw new AppError(403, "CONFIRM_PASSWORD", "Entre ton mot de passe pour confirmer cette action.", "Enter your password to confirm this action.");

      const ip = clientIp(req);
      if (opts.limit) await enforce(opts.limit, opts.limit.by === "user" && user ? user.id : ip);

      let body = undefined as B;
      if (opts.body) {
        let raw: unknown;
        try { raw = JSON.parse((await readBody(req, opts.maxBytes ?? 64_000)).toString("utf8") || "{}"); }
        catch (e) {
          if (e instanceof AppError) throw e;
          throw new AppError(400, "BAD_JSON", "La requête est mal formée.", "Malformed request.");
        }
        const parsed = opts.body.safeParse(raw);
        if (!parsed.success) {
          const fields: Record<string, string> = {};
          for (const i of parsed.error.issues) {
            const [fr, en] = i.message.split("|");
            fields[i.path.join(".") || "_"] ??= en ? (lang === "en" ? en : fr) : lang === "en" ? "Invalid value" : "Valeur invalide";
          }
          throw new AppError(422, "INVALID", "Vérifie les champs signalés.", "Check the highlighted fields.", fields);
        }
        body = parsed.data;
      }

      const params = Object.fromEntries(Object.entries((await route?.params) ?? {}).map(([k, v]) => [k, String(v)]));
      if (params.id !== undefined && !isUuid(params.id)) throw notFound();
      const result = await handler({
        req, user: user as U, body, params, query: new URL(req.url).searchParams, lang, t: makeT(lang),
        ip, ipHash: hmac(`ip:${ip}`).slice(0, 24), isMobileClient: req.headers.get("x-client") === "mobile",
      });
      if (opts.confirm) await raise("admin_sensitive", { action: new URL(req.url).pathname.replace(/[0-9a-f-]{36}/, "…") });
      return result instanceof Response ? result : json(result ?? { ok: true });
    } catch (e) {
      if (e instanceof AppError) return json({ error: { code: e.code, message: e.text(lang), fields: e.fields } }, { status: e.status });
      console.error("[api]", req.method, new URL(req.url).pathname, e);
      await watch("server_errors", 10, 600, "all");
      return json({ error: { code: "INTERNAL", message: makeT(lang)("Un problème est survenu chez nous. Réessaie dans un instant.", "Something went wrong on our side. Try again shortly.") } }, { status: 500 });
    }
  };
}

export const publicApi = <B = undefined>(o: Omit<Options<B>, "auth" | "permission">, h: (c: Ctx<B, SessionUser | null>) => Promise<unknown>) =>
  wrap<B, SessionUser | null>(o, h);
export const userApi = <B = undefined>(o: Omit<Options<B>, "auth">, h: (c: Ctx<B, SessionUser>) => Promise<unknown>) =>
  wrap<B, SessionUser>({ ...o, auth: true }, h);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s: string) => UUID.test(s);
