# Dopamine Land

A Three.js playground built with Vite and Web Audio. The lettering and toys are custom geometry. No remote assets or API keys are required at runtime.

[Play Dopamine Land](https://thinkscientist.github.io/dopamineland-gpt6.3-astra-high/)

## Deployment

Pushes to `main` trigger the [Pages workflow](https://github.com/thinkscientist/dopamineland-gpt6.3-astra-high/actions/workflows/pages.yml). It builds the site with Node.js 24 and publishes the contents of `dist/` to GitHub Pages. You can also run the workflow manually from the Actions tab.

## Run locally

Use Node.js 22 or later. Run `npm ci` and then `npm run dev`. Open the URL Vite prints. Run `npm run build` for a static site in `dist/`, or `npm run preview` to serve that build.

## Play

- Enable sound and swipe across the title to play notes.
- Select **Let’s play** and tap, click, or swipe across 12 toys per world. The game saves each world's progress until you reload the page or finish all four worlds and return home.
- Use the arrow keys to switch worlds, Space to pop a toy with the playground focused, and Escape to return home.
- The menu includes a motion switch. The initial setting follows the device's reduced motion preference.

## Verify

Install Chromium with `npx playwright install chromium`. With the dev server running at http://127.0.0.1:5173/, run `npm test`. Set the URL environment variable to test another local server. Run `node scripts/check.mjs 1440x900 390x844` for viewport captures in /tmp.

## Artwork

- Edit shapes in `src/inflate.js`, materials and models in `src/toys.js`, and composition in `src/worlds.js`.
- If the models or their order change, regenerate the optional WebGL-free sprite sheet with `node scripts/atlas.mjs` while the dev server is running.
- The cloud layer is rendered offline. Regenerate with a C++17 compiler and ImageMagick if you change `scripts/clouds.cpp`.

```sh
clang++ -std=c++17 -O3 -ffast-math scripts/clouds.cpp -o /tmp/dlcloud
/tmp/dlcloud | magick -size 2400x1000 -depth 8 rgba:- -quality 94 public/clouds.webp
```
