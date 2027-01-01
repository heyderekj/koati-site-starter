# Changelog

What changed in the starter, newest first. A site made from it brings these in through its own assistant (`AGENTS.md` § Updating from the starter). Each entry says what changed and where, so an assistant can tell which a site already has.

## 2027-01-01 — A section of its own on a smaller screen

- `packages/koati-astro/screens.mjs`, and the same file in `next/packages/koati-next`: a section can have another layout on tablets or phones (`layoutOnMobile: list`), or be hidden there (`onMobile: hidden`). It's drawn once for each way it is and CSS shows one. `koati-parts.json` says `screens: true`, so Koati offers it.
- `packages/koati-astro/Look.astro` and koati-next: the build names a section that can't be drawn with stand-in copy, which used to go missing from Koati without a word.
- To bring it in: copy both packages' files. Nothing on a page changes until somebody makes a section different on a screen. With Sanity, add string fields called `onTablet`, `onMobile`, `layoutOnTablet` and `layoutOnMobile` (`variantOn…` or `compositionOn…` where the choice is called that) to the sections' schemas, so its Studio knows them; Payload needs them on its blocks (`README.md`).

## 2026-12-31 — The brand check reads Tailwind

- `scripts/brand-check.mjs`: on a site with Tailwind in its `package.json`, a class with a color or typeface the kit hasn't got fails like any other: `bg-gray-100`, `text-[#3b82f6]`, `font-['Inter']`. A palette name the site sets itself (`--color-gray-…`, or in `tailwind.config`) is left alone. Nothing changes on a site without Tailwind.
- To bring it in: copy `scripts/brand-check.mjs` and its test.

## 2026-12-27 — Pages in Payload

- `packages/koati-astro/payload.mjs`, and the same file in `next/packages/koati-next`: pages come from Payload when `PAYLOAD_URL` is set, with their sections from a `blocks` field called `sections` or `layout`. `README.md` § Pages in Payload says what a page and its blocks need.
- `packages/koati-astro/pages.mjs`: what Sanity and Payload share. `src/content.config.ts` and `src/pages/[...slug].astro` pass on `list`, the field the sections are in.
- To bring it in: copy both packages' files and those two (in Next.js, `next/lib/pages.ts` and the page). Nothing changes on a site whose pages are in files or Sanity. It needs a Koati from 2026-12-27 or later.

## 2026-12-27 — Pages made of sections, in Next.js

- `next/packages/koati-next`: what `koati-astro` does, for the App Router. It lists the site's sections, draws each in every look it has, and marks which element shows which property, so Koati can build the page.
- `next/components/sections/`: six sections, listed in `next/lib/sections.ts`. A page's `sections`, in its frontmatter, says which it has. A page without any is as it was.
- `next/lib/pages.ts`: pages come from Sanity when `SANITY_PROJECT_ID` is set. `pages()` and `page()` are now async.
- `packages/koati-astro`: `readPages` in `sanity.mjs`, shared with Next.js. Nothing to change on an Astro site.
- To bring it in to a Next.js site: copy `packages/koati-next`, add it to `dependencies` and `transpilePackages`, copy the two routes in `app/.well-known/` and `lib/sections.ts`, and draw `<sections.Sections>` on the page. Then list this site's own sections. It needs a Koati from 2026-12-27 or later.

## 2026-12-26 — Previews on Cloudflare

- `wrangler.jsonc` and `next/wrangler.jsonc`: an empty `previews` block. Without it Cloudflare Workers Builds fails the preview of every pull request (`wrangler preview` asks for it), while the live site still builds.
- `brand/parts.json`: the section "Questions, as a section" is called "Common questions".
- To bring it in: add `"previews": {}` to `wrangler.jsonc` if the site is on Cloudflare, and rename the section if it's in this site's list.

## 2026-12-23 — Formatted text in a section

- `packages/koati-astro`: a property typed `RichText` (from `koati-astro/rich`) is formatted copy, and `koati-parts.json` lists it as `rich`. From Sanity it's the field's Portable Text as HTML: paragraphs, headings, quotes, lists, bold, italic, underline, strikethrough, code and links. Every word is escaped, and a link goes only where a link may.
- `src/components/sections/Text.astro`: a section that uses it, listed in `brand/parts.json`.
- To bring it in: copy `packages/koati-astro` and the section, and give any section of this site's own that needs it a `RichText` property drawn with `set:html`, in an element of its own.

## 2026-12-23 — Pages made of sections

- `src/components/sections/`: five sections built from Mast's parts (Points, Side by side, Quote, Questions, Invite), each listed in `brand/parts.json`. A page's `sections`, in its frontmatter, says which it has and holds their copy; `src/pages/[...slug].astro` draws them under the page's heading and body. A page without `sections` is as it was.
- `packages/koati-astro`: an Astro integration, `koati()` in `astro.config.mjs`. It reads what each section takes from its `interface Props`, lists them in `/.well-known/koati-parts.json`, draws each one under `/.well-known/koati-parts/` when the site is built, and marks which element shows which property. Nothing on the live site answers to anything sent to it.
- `src/content.config.ts`: pages come from Sanity instead of files when `SANITY_PROJECT_ID` is set (`README.md` § Pages in Sanity). The editorial pilot is unchanged.
- `scripts/brand-check.mjs`: the word rules reach the copy in `sections`.
- `AGENTS.md` § Sections: how to make one that people can change from Koati.
- Not yet: Koati's Content view doesn't list the copy in a file's `sections`; it reads them on the page.
- To bring it in: copy `packages/koati-astro`, add `"koati-astro": "file:packages/koati-astro"` to `dependencies` and `koati()` to `integrations`, take the `sections` lines in `src/content.config.ts` and the page, and the brand check's change. Then make this site's own sections, or copy the ones it can use.

## 2026-12-22 — Koati's look on the toolbar

- `outboard/mods/themes/koati/`: a theme for Outboard's toolbar in Koati's look (Figtree, white panels, near-black buttons, a release's color as its dot only). The font is in the folder with its license.
- `outboard/mods/index.tsx`: registers the theme and draws Koati's mark on the tab. The credit to Outboard and Corey Moen is in the code, not on the page.
- `scripts/outboard-mods.test.mjs`: checks that both are in the build, and that Outboard still has every class and variable the look styles.
- `package.json`: Outboard is pinned to an exact version, so it only changes when somebody updates it, and `npm test` says if the look needs a change.
- `README.md` § Comment and edit on the page: the lines for `outboard/outboard.json` that turn it on, and where Outboard's name still shows.
- To bring it in: copy `outboard/mods/`, keeping any mods of your own, then add `theme` and `ui.tabs` to `outboard/outboard.json` as the README shows.

## 2026-12-18 — Comments don't rebuild the site

- `netlify.toml`: `ignore` skips a build when a commit only touches `outboard/`. Outboard online commits each comment to `main`, and without it every comment rebuilt the live site. This is the line Outboard's `doctor` gives from 0.1.9.
- `README.md` § Comment and edit on the page: the same for Vercel (Ignored Build Step) and Cloudflare Workers Builds (watch paths).
- To bring it in: take the `ignore` line, or your host's setting from the README.

## 2026-12-18 — A Koati tab on Outboard's toolbar

- `outboard/mods/index.tsx`: a Koati tab in Outboard's toolbar (key K), with a count of what the team has open on this page. Its panel lists what's open (a row opens the card in Koati) and has one box to ask the team about the page, plus Point at a part, which turns on Koati's own picker. Two ⌘K entries come with it. It holds no token: it talks to Koati's line on the page through `window.koati`, so the person signs in to Koati there and every ask goes as them. Without Koati's line, the tab says so.
- `esbuild` in `devDependencies`: Outboard builds `outboard/mods/` with it.
- `scripts/outboard-mods.test.mjs` (in `npm test`): the tab builds the way Outboard builds it.
- `README.md` § Comment and edit on the page and `AGENTS.md` § Outboard: the tab, and that `outboard/mods/` is the site's own code, unlike the rest of `outboard/`.
- To bring it in: `npm i -D esbuild`, copy `outboard/mods/index.tsx` and the test, and take the two sections. It needs a Koati whose `window.koati` has `open()` (from 2026-12-18); with an older one the tab still sends asks and shows an empty list.

## 2026-12-17 — Built from Mast

- `@nocodesupplyco/mast-astro` (0.1.2) in `dependencies`. `src/layouts/Base.astro` is Mast's `BaseLayout`, with Koati's one line in its head; `src/pages/[...slug].astro` and `src/pilot/site-copy.astro` are built from `Section`, `Row`, `Col` and `ContentWrap`, keeping `data-koati-src` and `data-koati-field`; `src/components/CallToAction.astro` is Mast's `Button` (the `.cta` class is gone; `#primary-cta` stays).
- `src/styles/theme.css`: written by `npx @nocodesupplyco/mast-astro init`, then its colors and fonts pointed at `--ink`, `--paper`, `--accent` and `--font`, with shades as `color-mix()` of them. Light only. `--measure` is gone from `tokens.css`: Mast's columns set the width.
- `brand/parts.json`: Mast's parts, named by their path in the package. `scripts/brand-check.mjs` counts a part as there when its file starts with a package in `package.json`, so the check still needs no install.
- `.agents/skills/mast-build` and its link in `.claude/skills/`: Mast's guide for assistants, from `init`.
- `AGENTS.md` § Mast, `brand/DESIGN.md`, `README.md`: where the theme is, and that the brand lives in `tokens.css`.
- `next/` stays as it is: Mast for Astro is Astro's.
- To bring it in: `npm i @nocodesupplyco/mast-astro`, `npx @nocodesupplyco/mast-astro init`, point `theme.css`'s colors and fonts at the brand's variables as this one does, rebuild the pages from Mast's parts keeping the `data-koati-*` marks, and take the parts, the brand check's change and § Mast from here. Keep this site's words and tokens.

## 2026-12-17 — Outboard on the page

- `astro.config.mjs`: `outboard()` from `@nocodesupplyco/outboard` (a dev dependency, 0.1.8) in `integrations`, beside the Sanity pilot's. It runs in `astro dev`: comments pinned to the page, copy edited in place, releases as branches. A static build has no server for it, so the live site ships without it, and visitors load nothing new.
- `.gitignore`: `.outboard/`, where Outboard keeps its local secret.
- `README.md` § Comment and edit on the page: setting it up (`npx @nocodesupplyco/outboard init`), and where to read about hosting it for the team.
- `AGENTS.md` § Outboard: what `outboard/` holds, and that a comment there is not a card left for the assistant.
- The Next.js starter in `next/` doesn't have it yet: Outboard needs Next.js 16, and `next/` is on 15.
- To bring it in: `npm i -D @nocodesupplyco/outboard`, add `outboard()` to `integrations` in `astro.config.mjs`, `.outboard/` to `.gitignore`, and take § Outboard from `AGENTS.md`.

## 2026-12-04 — The starter in Next.js

- `next/`: the same site in Next.js (App Router, static export), for teams on Next.js. Words in `next/content/pages/*.md`, the page in `next/app/[[...slug]]/page.tsx` with `data-koati-field` and, on previews, `data-koati-src` on each part, and `/.well-known/koati-content.json` from `next/app/.well-known/koati-content.json/route.ts`, the same version 2 file the Astro site writes. Koati's one line comes from `NEXT_PUBLIC_KOATI_SITE`.
- Deploys to Vercel (root directory `next`), Cloudflare Workers (`next/wrangler.jsonc`) and Netlify (base directory `next`, `next/netlify.toml`). See `next/README.md`.
- An Astro site has nothing to bring in. `npm run brand-check` doesn't read `next/` yet.

## 2026-11-28 — The site's parts

- `brand/parts.json`: the parts the pages are built from, each with its name, file and when to use it. The starter lists its four: Page, Main heading, Lede and Button. Koati reads the file from `main` with the repository connection and shows it on Brand as Parts, and `get_brand` and `get_handoff` carry it to the assistant. It's never served on the live site, which names fields and never files.
- `npm run brand-check` fails on a component in `src/components/` that the list doesn't name, and on a part whose file isn't where the list says. A site with no `brand/parts.json` isn't held to a list.
- `AGENTS.md` § The brand and `brand/DESIGN.md`: build from a listed part first. A new one goes on the list in the same pull request.
- To bring it in: write `brand/parts.json` with your own parts (every file in `src/components/`, and anything else people will want reused), copy `scripts/brand-check.mjs` and its test, and take the new lines from `AGENTS.md` § The brand.

## 2026-11-27 — The brand check

- `npm run brand-check` (`scripts/brand-check.mjs`): plain Node, nothing to install. It reads `brand/` and fails on a color or a font the kit hasn't got (when `brand/rules.json` has Koati's "only the kit's colors" or "only the kit's type"), on words a word rule rules out in `src/content/pages/`, and on a `src/styles/tokens.css` that says something `brand/tokens.json` doesn't. Each problem has its file and line, and for a color the kit's closest one. `npm test` checks the check.
- `.github/workflows/brand-check.yml` runs it on each pull request that changes `src/` or `brand/`: a few seconds, no install or build, one billed minute on a private repository and none on a public one. Koati reads the result onto the card.
- `AGENTS.md`: run it before you open the pull request.
- `src/layouts/Base.astro`: the button's words are `var(--paper)`, not `white`, so the starter passes its own check.
- To bring it in: copy `scripts/brand-check.mjs`, `scripts/brand-check.test.mjs` and `.github/workflows/brand-check.yml`, add `brand-check` and `test` to `package.json`'s scripts, and take the line from rule 4 and § The brand in `AGENTS.md`. Remove the workflow's `if:` line, which only skips the starter's own repository. If your site shows more fields than `heading`, `lede` and the button label, add them to `FIELDS` at the top of the script.

## 2026-11-27 — The brand as files in the repository

- `brand/DESIGN.md`, `brand/tokens.json` and `brand/rules.json`. The map says where the brand lives and what never to do; the two JSON files are a dated copy of what was approved in Koati, written by your assistant from `get_brand`. An assistant that never calls Koati still finds the brand in the repository.
- `AGENTS.md` § The brand: write all of them, and `src/styles/tokens.css`, on the first pull request and again whenever an approved brand card is left for the assistant.
- To bring it in: copy `brand/`, then have your assistant fill the two JSON files from `get_brand`, keeping your `tokens.css` as it is. Replace § The brand in your `AGENTS.md` with the starter's.

## 2026-11-26 — Koati can read and change the words

- `/.well-known/koati-content.json`, built on every deploy from `src/content/pages/*.md` (`src/pages/.well-known/koati-content.json.ts`, `src/lib/content-manifest.ts`). Version 2 of Koati's format: each page's heading, lede and button label, and the file and frontmatter key the first two live at. With it, Koati reads the site's words and can turn a change somebody approves into a pull request on a `koati/` branch. The button label is nested, so its changes still go to your assistant.
- `data-koati-field` now names the page too: `index.heading`, `index.lede`, `index.cta_label` (was `heading`, `lede`, `cta.label`). Koati reads it as `entry.field`, so the bare names never matched an entry.
- To bring it in: copy both new files, add any of your own frontmatter fields to `FIELDS`, and change each `data-koati-field` to `{field(page, '<slug>')}`. Check that your host serves `/.well-known/koati-content.json` after the deploy.

## 2026-10-23 — Parts named by their field

- `data-koati-field` beside `data-koati-src` on the heading, the lede and the call to action (`src/pages/[...slug].astro`): `heading`, `lede`, `cta.label`. Koati names the part from it ("Heading", "CTA label"). Written on production too, since it names a field, never a file.
- To bring it in: add `data-koati-field="<the frontmatter key>"` to each element that already has `data-koati-src`.

## 2026-10-23 — The first one

- Astro site, one Markdown file per page in `src/content/pages/`, with `heading`, `lede` and `cta` in the frontmatter.
- Koati's one line on every page (`src/layouts/Base.astro`, `src/lib/koati.ts`) when `PUBLIC_KOATI_SITE` is set, with `data-build` for the commit it was built from.
- `data-koati-src="file:line"` on the parts people point at.
- The brand's tokens in `src/styles/tokens.css`, written from Koati's `get_brand` on the first pull request.
- Deploy buttons for Cloudflare, Netlify and Vercel (`wrangler.jsonc`, `netlify.toml`).
- MCP setup for Koati and GitHub in `.mcp.json`, `.cursor/mcp.json` and `.vscode/mcp.json`.
- `AGENTS.md`: work only on what's left, pull requests never `main`, hand it back.
