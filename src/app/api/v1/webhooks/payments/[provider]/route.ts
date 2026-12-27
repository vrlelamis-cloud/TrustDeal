import { publicApi, readBody } from "@/server/api";
import { handleWebhook } from "@/server/services/payments";

/** Appelé par le prestataire : pas de cookie, donc pas de CSRF ; la signature fait foi. */
export const POST = publicApi({ csrf: false }, async ({ req, params }) => handleWebhook(params.provider, (await readBody(req, 64_000)).toString("utf8"), req.headers));
