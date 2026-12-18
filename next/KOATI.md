# The starter in Next.js, with Sanity

This folder is [Mast for Sanity](https://github.com/nocodesupplyco/mast-sanity), No-Code Supply Co.'s Sanity Studio (`studio/`) and Next.js 16 site (`frontend/`), whose pages are a page builder of sections, rows, columns and blocks. Corey's own guide is `README.md` beside this file. This page says what the starter adds and how it fits with Koati.

It's the version for teams who want a CMS: a page's words live in Sanity, not in files. The Astro version at the repository's root keeps its words as files.

## What the starter adds

All in their own files, so Mast for Sanity's updates come in cleanly:

- `frontend/app/koati/KoatiLine.tsx`: Koati's one line, from `NEXT_PUBLIC_KOATI_SITE`. Inert for visitors; awake when somebody on your team opens the site from Koati.
- `frontend/app/koati/tokens.css` and `brand.css`: the brand's tokens (the same values as `brand/tokens.json` at the root, checked by `npm run brand-check`), and Mast's theme colors and font pointed at them. Mast's own `globals.css` is left as it is.
- Outboard: `frontend/app/outboard/[[...path]]/route.ts`, `frontend/proxy.ts`, the loader in the layout, and `withOutboard` in `frontend/next.config.ts`. Its files go in `frontend/outboard/`, with the same Koati tab as the Astro version in `frontend/outboard/mods/index.tsx` (`npm test` at the root checks the two are the same).

Two of Corey's files carry a few lines of ours, each marked `Koati`: `frontend/app/layout.tsx` (the imports, the line and Outboard's loader) and `frontend/next.config.ts` (Outboard, and Turbopack's root found from where the app sits instead of one machine's path).

## Set it up

Follow `README.md` here: a Sanity project, the three `.env` files, `npm install` and `npm run seed` in this folder, then `npm run dev`. It needs Node 22.12 or later.

## Put it on your host

On Vercel, import the repository with **Root Directory** `next/frontend`, and set `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET`, `SANITY_API_READ_TOKEN` and `NEXT_PUBLIC_KOATI_SITE`. The Studio goes up with `npx sanity deploy` from `studio/`.

## Connect it to Koati

1. On your board in Koati, open **Website**, add the site's address, and set `NEXT_PUBLIC_KOATI_SITE` to the `ws_…` it shows.
2. In the board's setup, under **CMS**, connect Sanity: the project id, a viewer token and the dataset. Koati reads every page's words from the page builder, block by block. Turn on publishing from Koati, with an Editor token, so an approved change goes straight to Sanity.
3. Connect the repository, so Koati hears deploys and pull requests.

## Comment and edit on the page

Outboard runs in `npm run dev` as it does in the Astro version: `npx @nocodesupplyco/outboard init` from `frontend/`, then open `/outboard`. Comments and releases work the same. Outboard's edit writes to files in the repository, and a page's words here live in Sanity, so change words from Koati or the Studio.

## Bring in Mast for Sanity's updates

This folder came in as a git subtree, so Corey's later changes merge in on a branch:

```sh
git subtree pull --prefix=next https://github.com/nocodesupplyco/mast-sanity.git main --squash
```

Then open a pull request. Only the two files above can meet a conflict.
