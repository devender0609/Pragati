# Builds and public safety (c12.18)

## Supported commands

| Command | What it produces | Draft lessons |
|---|---|---|
| `npm run build` | **The default and supported public build.** Typecheck, then `tools/build/buildVerified.mjs public dist`. Output: `dist/`; evidence: `dist.build-evidence.json`. | Excluded at build time; every output file is scanned, and the build fails on any draft marker. |
| `npm run build:public` | The same command (an alias of `npm run build`). | Excluded. |
| `npm run build:preview` | Internal reviewer preview: `buildVerified.mjs preview dist-preview`. | Included on purpose; the scan proves every draft is present. **Never deploy `dist-preview/`.** |
| `npm run dev` | Local development server. | Visible when `VITE_ENABLE_AUTHORED_LEARN_PREVIEW=true`. |
| `npx vite build` | Low-level developer command, **not** a supported public path. | Excluded when no preview flag is set. **Refused** (the build stops with an error) if the flag reaches it from a `.env` file or the shell. |

## How the protection works

1. **Build-time exclusion.** The Vite plugin `tools/build/authoredDraftExclusion.mjs` swaps the lesson-payload modules for generated, published-only modules. It turns source maps off and scans every output file against markers of every unpublished section; the build fails on any hit. This applies to every grade.
2. **The public build ignores the environment.** `buildVerified.mjs public` sets the preview flag to `false` and removes any `PRAGATI_AUTHORIZED_PREVIEW_BUILD` confirmation from the build's environment. A `.env.local` file or an exported shell variable cannot turn `npm run build` into a preview build.
3. **A preview needs two signals.** It needs both `VITE_ENABLE_AUTHORED_LEARN_PREVIEW=true` **and** `PRAGATI_AUTHORIZED_PREVIEW_BUILD=1`. The confirmation is not a `VITE_` variable, so it never reaches client code. Only `npm run build:preview` sets it. A production build that receives the flag without the confirmation is refused.
4. **Runtime visibility.** This is a separate, older control. The catalogue hides drafts unless preview is enabled. It does not replace build-time exclusion.

Evidence for all of this is in `qa-results/c12_18-default-build/ADVERSARIAL_DEFAULT_BUILD.json`: real builds through the real scripts, each output scanned.

## Trust boundary and remaining misuse risks

- **What is protected:** the files a public build writes, which are every chunk, asset and HTML file. Draft prose, goals, explanations, worked examples and summaries of unpublished sections are absent. The only permitted reference is an identity: the §7.4 artifact id, used as metadata.
- **What is not protected:**
  - Deploying `dist-preview/`, or any output of `npm run build:preview`, publishes drafts. That is the purpose of that command.
  - Someone who deliberately sets both the flag and the confirmation for a raw `vite build` gets a preview build. The two-signal rule prevents accidents, not intent.
  - Hosting settings live outside this repository. No CI workflow, `vercel.json`, Netlify, Firebase-hosting, Docker or other deployment configuration exists in the repository; the hosting dashboards were not inspected. If a host overrides the build command with `vite build`, the build is still public-safe while no preview flag is set, and it is refused if the flag is set. The documented host setting is `npm run build`.
  - The repository's source files contain the drafts. Anyone with source access can read them.
- **Not a security audit.** This covers unpublished-content exclusion from public bundles only. It is not a complete application-security review. No dynamic security scan (HawkScan) was run: no API key is configured, and none was requested or invented.
