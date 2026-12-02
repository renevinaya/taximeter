# Taximeter

A small web app that measures how much time, or money, a group of people spends together. You can use it for a meeting, for example. It works like a taxi meter: every person who joins starts their own clock, and the display shows the total of all clocks. It shows that total either as a duration (person-time) or as a cost at an hourly rate.

The app is a static single page with no backend. Everything runs in the browser.

**Live:** <https://taximeter.renemueller.eu>

## Features

- **+** adds a person and starts their clock. **−** stops the clock of the person who has been there longest. Stopped time still counts towards the total.
- The total updates live. It shows as a duration such as `1:02:03` (hours:minutes:seconds) or, with **Hourly Rate** on, as a cost such as `147.25 EUR`.
- You choose the hourly rate and the currency. The currency list holds the ISO 4217 codes that [`country-to-currency`](https://github.com/thiagodp/country-to-currency) maps countries to (154 codes).
- The settings (rate on/off, hourly rate, currency) are kept in the browser's `localStorage` under the key `taximeter`. If the stored value is missing or invalid, the app falls back to the defaults: 95 EUR per hour, rate off.
- The people and their clocks are **not** stored. Reloading the page resets the meter.

## Tech stack

- [Vue 3](https://vuejs.org/) (`<script setup>`, TypeScript) built with [Vite 8](https://vite.dev/)
- [Bulma 1](https://bulma.io/), compiled from Sass with [`sass-embedded`](https://www.npmjs.com/package/sass-embedded); only the Bulma modules in use are imported
- [PurgeCSS](https://purgecss.com/) and [`postcss-prune-var`](https://www.npmjs.com/package/postcss-prune-var) remove unused CSS rules and custom properties
- [`zod/mini`](https://zod.dev/packages/mini) validates the stored settings
- [`format-duration`](https://github.com/ungoldman/format-duration) formats the elapsed time
- Self-hosted Titillium Web font and favicon

## Requirements

- Node.js 20.19+ or 22.12+ (required by Vite 8)
- npm

## Development

```sh
npm ci            # install the exact versions from package-lock.json
npm run dev       # start the Vite dev server with hot reload
npm run build     # type-check with vue-tsc, then build into dist/
npm run serve     # serve the built dist/ locally (vite preview)
```

`npm run build` fails on any TypeScript error, including unused variables and parameters (`strict` mode, see [tsconfig.json](tsconfig.json)). The project has no automated tests and no linter.

## Project layout

| Path | Purpose |
|---|---|
| [index.html](index.html) | Page shell: header, footer and the `#app` mount point |
| [src/main.ts](src/main.ts) | Creates the Vue app and loads the styles |
| [src/App.vue](src/App.vue) | The meter: people, clocks, total, rate and currency |
| [src/settings.ts](src/settings.ts) | Loads, validates and saves the settings in `localStorage` |
| [src/sass/main.scss](src/sass/main.scss) | Brand colours and the Bulma modules in use |
| [src/sass/fonts.scss](src/sass/fonts.scss), [src/fonts/](src/fonts/) | Self-hosted Titillium Web |
| [public/](public/) | Files copied unchanged into `dist/`: `favicon.svg` and `robots.txt` |
| [postcss.config.js](postcss.config.js) | PurgeCSS and `postcss-prune-var` |
| [vite.config.js](vite.config.js) | Vite with the Vue plugin |
| [customHttp.yml](customHttp.yml) | HTTP security headers for the hosting (see [Deployment](#deployment)) |

## Styling

- Bulma is configured in [src/sass/main.scss](src/sass/main.scss): brand colours, the Titillium Web font family, and the widescreen and fullhd breakpoints turned off. To use another Bulma component, add its `@forward "bulma/sass/..."` line there.
- PurgeCSS keeps only the selectors it finds in `*.vue` files and `index.html`. A class that is only built at runtime from strings (for example `'is-' + colour`) is removed from the CSS. Write class names out in full, as in `useRate ? 'is-link' : undefined`.
- The favicon, [public/favicon.svg](public/favicon.svg), is a classic taximeter in Material Design's flat style, on a 48 × 48 grid and in the brand colours: a black meter on a taxi-yellow tile, with a blue display showing `1:23` in seven-segment digits, green and red start/stop buttons, and the red "for hire" flag that mechanical taximeters had.
- The build shows Sass deprecation warnings (`if-function` and others). They come from Bulma's own sources, not from this project, and don't affect the output.

## Deployment

The app is hosted on [AWS Amplify Hosting](https://docs.aws.amazon.com/amplify/latest/userguide/welcome.html) at <https://taximeter.renemueller.eu>, served through Amplify's CloudFront CDN.

- **Every push to `master` is built and deployed automatically.** Amplify builds the site and publishes `dist/`. Anything merged into `master`, including a Dependabot pull request, goes live within minutes, so build it locally before merging.
- The repo has no `amplify.yml`, so the build settings (build command and output directory) and the custom domain are kept in the Amplify console.
- `dist/` is not committed. It is a fully static site, so it could also be served from any other static web host.

To check a deployment, compare the asset names in the live page with a local `npm run build`, and look at the headers:

```sh
curl -s https://taximeter.renemueller.eu/ | grep assets/
curl -sI https://taximeter.renemueller.eu/
```

### HTTP headers

Amplify reads [customHttp.yml](customHttp.yml) ([custom headers](https://docs.aws.amazon.com/amplify/latest/userguide/custom-headers.html)) and sets these headers on every path:

- `Content-Security-Policy: default-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'`
  - `default-src 'self'`: the page may load scripts, styles, fonts, images and connections only from its own origin. This is why the font and the favicon are self-hosted. Anything new loaded from another host needs a matching CSP change. The build has no inline scripts and no `eval`, so it runs under this policy.
  - `base-uri`, `form-action` and `frame-ancestors` don't fall back to `default-src`, so they are set explicitly: no `<base>` element, no form submissions, no embedding in frames. `object-src 'none'` blocks plugins.
  - Trusted Types (`require-trusted-types-for`) is deliberately not set: Vue's runtime writes static content through `innerHTML`.
- `X-Frame-Options: DENY`: blocks framing (clickjacking) in browsers that predate `frame-ancestors`.
- `X-Content-Type-Options: nosniff`: browsers use the served content type instead of guessing one.
- `Referrer-Policy: strict-origin-when-cross-origin`: other sites only see the origin, never the full URL.
- `Cross-Origin-Opener-Policy: same-origin`: pages on other origins that open the app, or that it opens, get no `window.opener` reference to it.
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`: HTTPS only, for two years. `preload` has no effect on a subdomain; only the apex domain can be submitted to the browsers' HSTS preload list.

On another host, set the same headers in that host's configuration.

## Dependencies

- `package-lock.json` is committed, so use `npm ci` for reproducible installs and `npm install <pkg>@latest` for updates. Then run `npm audit` and `npm run build`.
- **Dependabot security updates:** [.github/dependabot.yml](.github/dependabot.yml) makes Dependabot open a pull request whenever a Dependabot alert appears. All open alerts are fixed together in one pull request, with commit messages prefixed `fix(deps)`. Routine version updates are off (`open-pull-requests-limit: 0`), so updating to new releases stays a manual step. Security updates also have to be switched on in the repository settings: **Settings → Advanced Security → Dependabot security updates** (Dependabot alerts must be on too). There is no CI, and merging deploys straight to production (see [Deployment](#deployment)), so build a Dependabot branch locally with `npm ci && npm run build` before merging it.
- **TypeScript stays on 6.x.** `vue-tsc` 3 relies on TypeScript's JavaScript API, which TypeScript 7 no longer ships.
- **`minimatch` override:** the newest `postcss-prune-var` still depends on minimatch 9, which has known vulnerabilities. The `overrides` entry in [package.json](package.json) forces minimatch 11 for it. Remove the override once `postcss-prune-var` updates its own dependency.
