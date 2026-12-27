/** Every published page in Sanity, by its place on the site: its picture fields as addresses, and `document`, its id. */
export function readPages(
    from: { projectId: string; dataset?: string; token?: string; type?: string },
    warn?: (says: string) => void,
): Promise<{ id: string; data: Record<string, any>; document: Record<string, any> }[]>;
