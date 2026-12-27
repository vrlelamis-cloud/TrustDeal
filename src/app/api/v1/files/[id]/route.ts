import { publicApi } from "@/server/api";
import { readFile } from "@/server/files";

export const GET = publicApi({}, async ({ params, user, query }) => {
  const f = await readFile(params.id, user, query.get("t"));
  return new Response(new Uint8Array(f.data), {
    headers: {
      "Content-Type": f.mimeType,
      // Une image ne change jamais : le téléphone la garde, ce qui économise des données
      "Cache-Control": f.sensitive ? "no-store" : "private, max-age=604800, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
});
