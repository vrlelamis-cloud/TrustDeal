import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default {
  // Toutes les pages sont personnelles et calculées à la demande : aucun cache partagé.
  ...defineCloudflareConfig(),
  // Le client Prisma pour Workers est généré juste avant par npm run cf:build
  buildCommand: "npx next build",
};
