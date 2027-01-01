# A site you own

A marketing site as files in your own repository, on your own host, changed by the assistant your team already uses — inside your brand's rules. Nothing here needs Koati to run, and every part of it can move somewhere else this afternoon.

## Put it on your host

Each button copies this template into a new repository on your own GitHub and deploys it from there.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/heyderekj/koati-site-starter)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/heyderekj/koati-site-starter)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/heyderekj/koati-site-starter&env=PUBLIC_KOATI_SITE)

Then, on GitHub, protect `main` (Settings → Branches) so changes arrive as pull requests a person merges.

Rather use Next.js? The same starter in Next.js is in [`next/`](next/README.md), with its own Deploy buttons.

## Connect it to Koati

1. On your board in Koati, open **Website**, add the site's address, and copy the `ws_…` it shows.
2. Set `PUBLIC_KOATI_SITE` to it in your host's environment settings and deploy again. The one line is now on every page — inert for visitors, awake when somebody on your team opens the site from Koati or adds `#koati` to its address.
3. In the site's settings in Koati, **Connect the repository**. Koati hears deploys and pull requests and puts them beside the cards they're for. It can't read or change a file.

## Change it

- **By pointing:** open the live page from Koati, point at a heading, change its words or comment. It lands on a card.
- **By your assistant:** leave the card for it in Koati. It reads `AGENTS.md`, makes the change in `src/content/pages/`, and opens a pull request naming the card. You merge; Koati sees it go live.
- **By hand:** edit `src/content/pages/*.md` and open a pull request.

Every pull request runs `npm run brand-check`: it fails on a color, a typeface or words your brand in `brand/` rules out, and Koati shows what it found on the card.

The pages are built from [Mast](https://github.com/nocodesupplyco/mast-astro), a small set of sections, rows, columns and cards. Its theme (`src/styles/theme.css`) takes its colors and type from your brand, so the brand stays in one place.

`npm install`, then `npm run dev` to work on it locally. It needs Node 22.12 or later.

## Pages made of sections

Below its heading, a page is a list of sections, top to bottom. Each one names its part and holds the copy that part takes:

```yaml
sections:
    - part: quote
      key: marisol
      quote: I sold the car in March.
      name: Marisol
      layout: centered
```

A part is a file in `src/components/sections/`: `Quote.astro` is `quote`. What it takes, and what it can look like, is its own `interface Props`, so that's the only place a limit is written. The starter has five: points, side by side, quote, questions and invite. A sixth is one more file and a line in `brand/parts.json`.

When the site is built, [`packages/koati-astro`](packages/koati-astro/README.md) lists the parts in `/.well-known/koati-parts.json` and draws each one, in every look it has, under `/.well-known/koati-parts/`, with stand-in copy. That's what lets Koati show a new section in its place on the page before anybody saves it. Those pages ask search engines to leave them out. If you add a sitemap, filter out `/.well-known/`.

## Pages in Sanity

The same pages can live in [Sanity](https://www.sanity.io) instead of files. Set `SANITY_PROJECT_ID` where the site is built, `SANITY_DATASET` if it isn't `production`, and `SANITY_READ_TOKEN` with a viewer token if the dataset is private. Every published document of type `page` is then a page:

- `slug.current` is its address, and `home` is the front page. A page without one is left off the site.
- `title`, `description`, `heading`, `lede` and `cta` are what they are in a file. All but `cta` are needed: a published page without one stops the build and says which, so the site stays as it was. Make them required in your schema.
- `sections` is its list of sections. `_type` names the part, and Koati adds, moves and changes them there.

The site reads Sanity when it's built, so have Sanity build it on publish: make a deploy hook on your host, then a webhook to it in Sanity under API.

## Pages in Payload

Or in [Payload](https://payloadcms.com). Set `PAYLOAD_URL` to its address where the site is built, `PAYLOAD_COLLECTION` if it isn't `pages`, and `PAYLOAD_API_KEY` if only its users may read the pages (`PAYLOAD_USERS` if those aren't in `users`). A page needs what it does in Sanity, with `slug` as a text field, and:

- Its sections are a `blocks` field called `sections` or `layout`. A block's `slug` names the part (`sideBySide`), and its fields are the part's properties.
- **Add a checkbox called `hidden` to each block** so Koati can hide a section. Payload leaves out a field a block doesn't have.
- For a section that's different on a tablet or a phone, add text fields called `onTablet` and `onMobile`, and `layoutOnTablet` and `layoutOnMobile` to a block with a `layout` (`variantOn…` or `compositionOn…` when it's called that). Koati offers it once a block has all of them.
- A picture is an `upload` field. The part gets its address as `image` and its alt text as `imageAlt`.
- Formatted text (`RichText`) is a `richText` field with Payload's Lexical editor.
- A document a field points at, other than an upload, isn't given to the part: it can hold what isn't for the page.

The site reads Payload when it's built, so call your host's deploy hook from the collection's `afterChange`.

## Comment and edit on the page

[Outboard](https://github.com/nocodesupplyco/outboard) comes with the starter: a small toolbar on the site itself where your team pins a comment to the thing they mean, changes copy in place, and gathers changes into a release with its own preview. Everything it keeps is a file in `outboard/` and every change is a commit, so Koati sees it the way it sees any other change to the repository.

It runs in `npm run dev` today. Set it up once, with the email you'll sign in with:

```sh
npx @nocodesupplyco/outboard init --email you@example.com --url http://localhost:4321
npm run dev
```

Open `http://localhost:4321/outboard` and sign in; on your own machine the sign-in link shows on the page.

When Outboard is online for the team, each comment is a commit to `main`. So a comment doesn't rebuild the live site, skip builds where only `outboard/` changed: `netlify.toml` already does; on Vercel set the project's Ignored Build Step to `! git diff --name-only HEAD^ HEAD | grep -qv '^outboard/'`; on Cloudflare Workers Builds, add `outboard/*` to the build watch paths' exclude list. `npx @nocodesupplyco/outboard doctor` checks it (from Outboard 0.1.9).

Outboard's toolbar has a Koati tab (press K). It shows what your team has open on this page in Koati, and has one box to ask them about the page. It uses Koati's own sign-in on the page and holds no keys; the tab is `outboard/mods/index.tsx`, built by Outboard with `esbuild`.

The toolbar also has Koati's look: Figtree, white panels and near-black buttons, in `outboard/mods/themes/koati/`. After `init`, turn it on for everyone and put the Koati tab on the bar by adding this to `outboard/outboard.json`:

```json
"theme": { "name": "koati" },
"ui": { "tabs": ["chat", "content", "inbox", "koati", "settings"] }
```

The toolbar is [Outboard](https://github.com/nocodesupplyco/outboard), made by Corey Moen at No-Code Supply Co. Its name still shows on its sign-in page, in some of its messages and in the `/outboard` address, which a theme can't change. The Koati tab doesn't show on a phone yet.

Koati's look and tab are this site's own files, so updating Outboard doesn't touch them. Outboard is pinned to an exact version in `package.json`: to update, run `npm i -D -E @nocodesupplyco/outboard@latest`, then `npm test`, which fails and says what to change if the new version renamed something the look depends on.

The live site stays static, and a static build ships without Outboard, so visitors never load it. To have it on the live site for your team, host it on Cloudflare Workers with `npx @nocodesupplyco/outboard deploy cloudflare` (it needs an Astro adapter and the Workers Paid plan); see Outboard's guide, [Put it online](https://github.com/nocodesupplyco/outboard#put-it-online). Outboard is at 0.1 and still changing.

## Run the editorial pilot on Vercel

Set `KOATI_SANITY_PILOT=1`, `SANITY_PROJECT_ID`, and `SANITY_DATASET` in the Vercel project for production and previews. If the dataset is private, set `SANITY_READ_TOKEN` to a server-side viewer token. Connect that dataset in Koati's site settings and use Sanity Studio to publish a document with ID `koati-site-copy` in a collection with three string fields, `heading`, `lede`, and `ctaLabel`. Point the Koati snippet at the board's site as above.

The two pilot pages are `/pilot` and `/pilot/contact`. Both use the same CTA component and read its published label at request time. A copy correction published in Sanity can appear on the current production build while a redesign is still open in a GitHub pull request. Open both pages in Koati so it can read where the CTA is used. The pilot sends only a fingerprint of the fields each page rendered in the `X-Koati-Content-Revision` response header. Koati can compare this with what was present when the preview went up for review.
