import { publicApi } from "@/server/api";
import { phoneRequestSchema } from "@/lib/validation";
import { requestLoginCode } from "@/server/services/auth";

export const POST = publicApi({ body: phoneRequestSchema, limit: { name: "otp-request-ip", max: 40, windowSec: 900 } }, async ({ body, t }) => {
  await requestLoginCode(body.phone);
  return { message: t("Si ce numéro est vérifié, un code vient d'être envoyé.", "If this number is verified, a code has been sent.") };
});
