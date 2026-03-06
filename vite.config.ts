/// <reference types="vitest" />
import { defineConfig } from "vite";

import viteTsConfigPaths from "vite-tsconfig-paths";

export default defineConfig(({ mode }) => ({
  plugins: [viteTsConfigPaths()], // angular(),
  test: {
    // Use jsdom for DOM APIs in Angular tests
    environment: "jsdom",
    globals: true,
    // Ensure our test setup file is loaded
    setupFiles: "test/test-setup.ts",
    // Inline Angular and related libs so Vitest pre-bundles/transforms them correctly
    deps: {
      inline: [
        "@angular/compiler",
        "@angular/core",
        "@angular/common",
        "@angular/forms",
        "@analogjs/vitest-angular",
      ],
    },
  },
}));
