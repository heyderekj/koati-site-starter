import type { ComponentType, ReactElement } from 'react';

/** A section's file, imported whole: `import * as Quote from '@/components/sections/Quote'`. */
type Section = { default: ComponentType<any>; sample?: Record<string, unknown> };

export default function koati(options: {
    /** Each section, by what a page calls it: `riderQuote` for `RiderQuote.tsx`. */
    parts: Record<string, Section>;
    /** Where their files are, from where the site is built. */
    folder?: string;
    /** Where that is in the repository, when the site is in a folder of it: `next`. */
    root?: string;
}): {
    /** A page's sections, in order. `page` is what Koati saves to: the page's id, or its document in Sanity. */
    Sections(props: { of?: Record<string, unknown>[]; page: string; list?: string }): Promise<ReactElement>;
    /** One section in every look it has, for Koati to show in its place on a page. */
    Looks(props: { part: string }): Promise<ReactElement>;
    /** What `/.well-known/koati-parts.json` says. */
    list(drawn?: string): { version: 1; parts: Record<string, unknown>[] };
    names: string[];
};
