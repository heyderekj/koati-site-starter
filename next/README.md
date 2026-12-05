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

## Change it

Edit `content/pages/*.md`, point at a part on the live page from Koati, or leave the card for your assistant: it reads `AGENTS.md` at the repository's root. If you move this app to the root of its own repository, change `CONTENT` in `lib/pages.ts` to `content/pages`, so Koati names the right file.

`npm install`, then `npm run dev`.
