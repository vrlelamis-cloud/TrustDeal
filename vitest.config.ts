import { defineConfig } from "vitest/config";

const url = process.env.TEST_DATABASE_URL ?? "postgresql://trustdeal:trustdeal@localhost:5432/trustdeal_test";

export default defineConfig({
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  test: {
    globalSetup: "./tests/global-setup.ts",
    fileParallelism: false,
    testTimeout: 30_000,
    env: {
      DATABASE_URL: url, APP_URL: "http://localhost:3000", APP_SECRET: "secret-de-test-secret-de-test-secret",
      PAYMENT_PROVIDER: "sandbox", PAYMENT_WEBHOOK_SECRET: "webhook-de-test-webhook-de-test-webhook",
      EMAIL_PROVIDER: "sandbox", SMS_PROVIDER: "sandbox", CRON_SECRET: "cron-de-test-cron-de-test", TRUST_PROXY: "true",
    },
  },
});
