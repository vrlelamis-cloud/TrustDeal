/** Erreurs des pages (celles de l'API sont comptées dans server/api.ts). Le détail reste dans les journaux du serveur. */
export async function onRequestError(error: unknown, request: { path: string; method: string }) {
  console.error("[page]", request.method, request.path.split("?")[0], error);
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { watch } = await import("./server/alerts");
  await watch("server_errors", 10, 600, "all");
}
