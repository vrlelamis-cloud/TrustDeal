import { json, readBody, userApi } from "@/server/api";
import { FilePurpose } from "@/generated/prisma/enums";
import { AppError } from "@/lib/errors";
import { MAX_UPLOAD, storeImage } from "@/server/files";

/** Corps brut de l'image ; usage dans ?purpose=. Plus léger qu'un formulaire multipart. */
export const POST = userApi({ limit: { name: "upload", max: 60, windowSec: 3600, by: "user" } }, async ({ req, user, query }) => {
  const purpose = query.get("purpose") as FilePurpose;
  if (!Object.values(FilePurpose).includes(purpose)) throw new AppError(422, "INVALID", "Usage du fichier inconnu.", "Unknown file purpose.");
  return json(await storeImage(user.id, purpose, await readBody(req, MAX_UPLOAD)), { status: 201 });
});
