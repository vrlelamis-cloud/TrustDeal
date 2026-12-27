import { publicApi } from "@/server/api";
import { forgotSchema } from "@/lib/validation";
import { forgotPassword } from "@/server/services/auth";

export const POST = publicApi({ body: forgotSchema, limit: { name: "forgot-ip", max: 30, windowSec: 3600 } }, async ({ body, ipHash, t }) => {
  await forgotPassword(body.email, ipHash);
  return { message: t("Si un compte existe avec cet email, un lien vient d'être envoyé.", "If an account exists with this email, a link has been sent.") };
});
