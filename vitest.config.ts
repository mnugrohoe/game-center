/// <reference types="vitest" />

import { defineConfig } from "vitest/config";

// One test run for the whole workspace.
export default defineConfig({
  test: {
    globals: true,
    environment: "jsdom",
  },
});
