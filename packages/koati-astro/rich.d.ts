/** Formatted copy, as HTML: what a section draws with `set:html`, and what Koati gives bold, links and lists to. */
export type RichText = string;
export function isBlocks(value: unknown): boolean;
export function toHtml(blocks: unknown[], picture?: (value: unknown) => string | undefined): string;
