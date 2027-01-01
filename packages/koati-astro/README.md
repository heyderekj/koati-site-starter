# koati-astro

Pages made of sections, that Koati can add to, move and change. For any Astro 7 site, with or without Sanity, whatever its components are built from.

```js
// astro.config.mjs
import koati from 'koati-astro';

export default defineConfig({ integrations: [koati({ sections: 'src/components/sections' })] });
```

```astro
---
import Sections from 'koati-astro/Sections.astro';
---
<Sections of={page.sections} page={page.id} />
```

Every `.astro` file in the folder is a section. `RiderQuote.astro` is `riderQuote`: a section's `part` in a file, or its `_type` in Sanity.

## What it does

- **Reads what each section takes** from its own `interface Props`, and lists it in `/.well-known/koati-parts.json`. A string is copy, a link or a picture by its name (`href`, `image`, `teamPhoto`); a union of strings is a choice; a boolean is a switch; `RichText` is formatted copy; an array of a shape is a list.
- **Draws each section** in every look it has, up to 48, at `/.well-known/koati-parts/<part>`, when the site is built. The copy is a stand-in, or the section's own: `export const sample = { heading: '…' }`. A section that can't be drawn that way is left out and named in the build's log, and never stops the build.
- **Says where things are on the page.** Comments around each section (`<!--koati:section marisol quote-->`) and `data-koati-prop="heading"` on the element that shows it. It finds the element by drawing the section twice, once with each value marked, and keeps the marks only when nothing else changed.

A section that cuts, counts or rewrites its copy is left unmarked, and the build says so. Keys and ids are written the way an address would have them (`l%C3%B6sungen`).

It adds no JavaScript to the site, and nothing on the live site answers to anything sent to it.

## On a smaller screen

A section can have another layout on a tablet or a phone, or not be there at all:

```yaml
- part: points
  layout: cards
  layoutOnMobile: list
  onTablet: hidden
  onMobile: shown
```

It works for a choice called `layout`, `variant` or `composition`. What a screen doesn't say, it takes from the next one up. Such a section is drawn once for each way it is, in a `<div style="display:contents">` with the screens it's for, and CSS shows one of them: tablets are below 992px and phones below 768px. Every other section is drawn once, with nothing around it. An `id` inside a section drawn twice is on the page twice, so put an anchor somewhere else.

## Formatted copy

```astro
---
import type { RichText } from 'koati-astro/rich';

interface Props {
    body: RichText;
}
---
<div set:html={Astro.props.body} />
```

It's HTML by the time a section has it. Kept in Sanity, it's the field's Portable Text: paragraphs, headings, quotes, lists, bold, italic, underline, strikethrough, code and links, with every word escaped. Give it an element of its own, so Koati can tell which one shows it.

## Pages in Sanity

```js
import { sanityPages } from 'koati-astro/sanity';

const pages = defineCollection({ loader: sanityPages({ projectId, dataset, token }), schema });
```

Every published `page` document, by its slug, read when the site is built. Pictures arrive as addresses on Sanity's CDN.

## Not here yet

- In formatted text, blocks and marks of the site's own (an embed, a footnote). The build names each one it leaves out.
- The crop and hotspot somebody sets on a picture in Sanity.
- Lists of plain strings (`string[]`) and lists inside a list. Koati is told they're there, and offers nothing for them.
- Pictures typed as `ImageMetadata`, which come from the repository.
