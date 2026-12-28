import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  experimental: { authInterrupts: true }, // page 403 dédiée
  // Repère de version, gravé à la construction : sert à proposer la mise à jour
  env: { TD_HOST: process.env.NETLIFY ? "netlify" : "", NEXT_PUBLIC_BUILD: process.env.VERCEL_DEPLOYMENT_ID || process.env.DEPLOY_ID || process.env.RENDER_GIT_COMMIT || String(Date.now()) },
  // Outils de développement que Next.js embarquerait inutilement (surtout visible sur Cloudflare)
  outputFileTracingExcludes: {
    "/*": [
      "prisma", "typescript", "vitest", "vite", "rolldown", "lightningcss*", "miniflare", "workerd", "wrangler", "esbuild", "tsx", "effect", "mysql2",
      "@prisma/{config,debug,dev,engines,engines-version,fetch-engine,get-platform,query-plan-executor,streams-local,studio-core}",
      "@electric-sql", "@opennextjs", "@cloudflare", "@aws-sdk", "@aws-crypto", "@smithy", "@tailwindcss", "@vitest", "@esbuild", "@rolldown", "@oxc-project", "@visx", "@radix-ui", "@ast-grep", "d3-*",
    ].map((d) => `./node_modules/${d}/**`),
  },
  outputFileTracingIncludes: { "/**/opengraph-image": ["./src/fonts/*.ttf"] }, // polices de l'aperçu WhatsApp
  serverExternalPackages: ["sharp", "pg", "nodemailer", "@node-rs/argon2"],
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        // Le lien d'invitation et les jetons d'email ne fuient pas vers un autre site
        { key: "Referrer-Policy", value: "same-origin" },
        { key: "Permissions-Policy", value: "camera=(self), geolocation=(), microphone=(), payment=()" },
        ...(((process.env.APP_URL || process.env.RENDER_EXTERNAL_URL)?.startsWith("https://") || process.env.VERCEL) ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }] : []),
      ],
    }];
  },
};
export default config;
