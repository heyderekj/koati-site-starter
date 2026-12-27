# A site you own, in Next.js

The same starter as the Astro one at the repository's root, built with Next.js: words as files in `content/pages/`, a static export any host serves, and Koati's one line on every page. Koati reads `/.well-known/koati-content.json` to know where each page's words live, so a word changed in Koati becomes a pull request a person merges.

## Put it on your host

The app is in this repository's `next/` folder. Each host builds that folder.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/heyderekj/koati-site-starter&root-directory=next&env=NEXT_PUBLIC_KOATI_SITE)
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/heyderekj/koati-site-starter/tree/main/next)

- **Netlify:** import the repository, set **Base directory** to `next`. `next/netlify.toml` sets the rest (build `npm run build`, publish `out`).

Then, on GitHub, protect `main` so changes arrive as pull requests a person merges.

## Connect it to Koati

1. On your board in Koati, open **Website**, add the site's address, and copy the `ws_…` it shows.
2. Set `NEXT_PUBLIC_KOATI_SITE` to it in your host's environment settings and deploy again.
3. In the site's settings in Koati, connect the repository.

## Pages made of sections

A page is its heading and body, then its `sections`, in its file's frontmatter: each names its part and holds what that part takes. On a page like this, **Edit** in Koati adds, moves, hides and changes sections, and Publish merges the pull request it made.

- **A section** is a component in `components/sections/`. Its `interface Props` says what people can change: a string is copy, a link or a picture by its name (`href`, `image`), a union of strings is a choice, a boolean a switch, `RichText` (from `koati-next/rich`) formatted copy, and an array of a shape a list. A new one also goes in `lib/sections.ts`, under its file's name with a small first letter.
- **Give each piece of copy an element of its own.** `<p>{lede}</p>`, not `<p>As they said: {lede}</p>`, or Koati can't tell which element shows it. A section that cuts or rewrites its copy is drawn as it is, and the build says Koati can't point inside it.
- **What runs in the browser** goes in a component of its own with `'use client'`, inside the section. A section that uses a hook itself, or is `'use client'`, can be moved, hidden and changed from its panel, but Koati can't tell which element shows which copy.
- **Where Koati looks:** `/.well-known/koati-parts.json` lists the sections, and `/.well-known/koati-parts/` draws each one in every look it has. Both are made when the site is built.

`packages/koati-next` does this. It adds no JavaScript to the site, and nothing on the live site answers to anything sent to it.

## Pages in Sanity or Payload

Set `SANITY_PROJECT_ID` where the site is built, and pages come from [Sanity](https://www.sanity.io) instead of files, the same as in the Astro version: the repository's `README.md` § Pages in Sanity says what a page needs. The site reads Sanity when it's built, so have Sanity build it on publish.

Or set `PAYLOAD_URL`, and they come from [Payload](https://payloadcms.com): § Pages in Payload there says what a page and its blocks need.

## Change it

Edit `content/pages/*.md`, point at a part on the live page from Koati, or leave the card for your assistant: it reads `AGENTS.md` at the repository's root. If you move this app to the root of its own repository, change `CONTENT` in `lib/pages.ts` to `content/pages` and take `root` out of `lib/sections.ts`, so Koati names the right files.

`npm install`, then `npm run dev`.
