# jryati

[فتح موقع جريتي · Open Jryati](https://jryati.preciousborage65.chatgpt.site/)

A browser-based running journal in Moroccan Darija. The public edition starts with an empty journal. It includes a 5 km pace calculator, editable sessions, training goals, comparison charts, JSON backup and restore, and Apple Health running-summary imports.

## Run locally

Use Node.js 22 or later. Run `npm install`, `npm run build`, then `npm start` and open http://127.0.0.1:8080. For a type check, run `npx tsc --noEmit` after installing dependencies.

## Static deployment

Publish the contents of `dist/` at the root of a site or under a subpath. The prebuilt bundle is included. Rebuild after changing source files. For GitHub Pages with branch deployment, copy the contents of `dist/` into the root of a dedicated Pages branch and select that branch in Pages settings.

## Data

Records live in localStorage in the visitor's browser profile and origin. Anyone using that profile can access them. Clearing site data removes records. Export a JSON backup before changing devices, browsers or site addresses. Keep backups private.

Apple Health ZIP and XML files are processed on the device. Only selected running summaries are kept. No user account, private journal, API key, location tracks or personal sample sessions are included. The optional iPhone shortcut uses a URL fragment which can appear in browser history. The automatic save preference applies to the paired browser.

The 5 km estimate is a descriptive summary of up to three recent tests or races. It is not a medical assessment or a prediction guarantee.

Font notices are in `public/Inter.txt` and `public/Noto.txt`.
