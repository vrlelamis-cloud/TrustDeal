import { userApi } from "@/server/api";
import { conflict } from "@/lib/errors";
import { sendVerification } from "@/server/services/auth";

export const POST = userApi({}, async ({ user }) => {
  if (user.emailVerifiedAt) throw conflict("Ton email est déjà confirmé.", "Your email is already confirmed.");
  await sendVerification(user);
});
