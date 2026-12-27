/** Every published page in Payload, by its place on the site: its pictures as addresses, `list`, the field its sections are in, and `document`, what Koati knows it by. */
export function readPages(
    from: { url: string; collection?: string; apiKey?: string; users?: string },
    warn?: (says: string) => void,
): Promise<{ id: string; data: Record<string, any>; document: Record<string, any> }[]>;
