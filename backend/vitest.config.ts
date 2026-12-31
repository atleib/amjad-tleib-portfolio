import { defineConfig } from "vitest/config";

// The backend has its own config so Vitest doesn't pick up the site's
// root config (jsdom, React plugin, tests/unit only).
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
