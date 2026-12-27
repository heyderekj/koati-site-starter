import type { Metadata } from 'next';
import { sections } from '@/lib/sections';

/** One section in every look it has, with stand-in copy, for Koati to show in its place on a page. Drawn when the site is built. */
export const dynamicParams = false;
export const metadata: Metadata = { robots: { index: false } };

export const generateStaticParams = () => sections.names.map((part) => ({ part }));

export default async function Part({ params }: { params: Promise<{ part: string }> }) {
    return <sections.Looks part={(await params).part} />;
}
