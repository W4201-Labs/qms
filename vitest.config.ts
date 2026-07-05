import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["tests/**/*.test.ts", "engine/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["engine/**/*.ts"],
      exclude: ["engine/**/*.test.ts"],
    },
  },
});
