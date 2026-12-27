import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "/Autonomus-AI-Craft/miniature-world/",
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"]
  }
});
