/**
 * Contexte de la requête en cours quand l'application tourne sur Cloudflare Workers, sinon undefined.
 * Lu par son symbole public pour ne rien importer sur Render ou en local.
 */
type ImagesBinding = {
  info(s: ReadableStream): Promise<{ format: string; width?: number; height?: number }>;
  input(s: ReadableStream): {
    transform(o: { width: number; height: number; fit: "scale-down" }): {
      output(o: { format: "image/webp"; quality: number; anim?: boolean }): Promise<{ response(): Response }>;
    };
  };
};
export type CloudflareRequest = { env: { IMAGES?: ImagesBinding; HYPERDRIVE?: { connectionString: string } }; ctx: { waitUntil(p: Promise<unknown>): void } };

export const cloudflareRequest = (): CloudflareRequest | undefined =>
  (globalThis as Record<symbol, unknown>)[Symbol.for("__cloudflare-context__")] as CloudflareRequest | undefined;
