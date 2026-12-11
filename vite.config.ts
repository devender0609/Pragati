import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
// v0.84.0-c12.17 checkpoint 125 — public builds exclude unpublished authored
// lessons at build time and fail if any draft marker reaches an output file.
// Preview builds need VITE_ENABLE_AUTHORED_LEARN_PREVIEW=true AND the
// PRAGATI_AUTHORIZED_PREVIEW_BUILD=1 confirmation that only `npm run
// build:preview` sets (c12.18); otherwise a build with the flag is refused.
// The supported public build is `npm run build`.
import { authoredDraftExclusion } from './tools/build/authoredDraftExclusion.mjs';

export default defineConfig({
  plugins: [authoredDraftExclusion(), react()],
  build: {
    rollupOptions: {
      input: {
        // The product.
        main: resolve(__dirname, 'index.html'),
        // v0.77 — the visual exploration harness. A second entry rather
        // than a route inside the app: three unapproved Home concepts
        // must not be reachable from the product, and the product's
        // tests must not have to accommodate them.
        concepts: resolve(__dirname, 'concepts.html'),
      },
    },
  },
});
