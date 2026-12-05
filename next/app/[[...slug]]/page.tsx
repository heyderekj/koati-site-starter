import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { marked } from 'marked';
import { field } from '@/lib/content-manifest';
import { src } from '@/lib/koati';
import { page as find, pages } from '@/lib/pages';

type Props = { params: Promise<{ slug?: string[] }> };

const idOf = (slug?: string[]) => (slug?.length ? slug.join('/') : 'index');

export function generateStaticParams() {
    return pages().map((p) => ({ slug: p.id === 'index' ? [] : p.id.split('/') }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const p = find(idOf((await params).slug));
    return p ? { title: p.data.title, description: p.data.description } : {};
}

export default async function Page({ params }: Props) {
    const p = find(idOf((await params).slug));
    if (!p) notFound();
    const { data } = p;

    return (
        <main>
            <h1 data-koati-src={src(p, 'heading')} data-koati-field={field(p, 'heading')}>
                {data.heading}
            </h1>
            <p className="lede" data-koati-src={src(p, 'lede')} data-koati-field={field(p, 'lede')}>
                {data.lede}
            </p>
            {data.cta && (
                <a className="cta" id="primary-cta" href={data.cta.href} data-koati-part="primary-cta" data-koati-src={src(p, 'label')} data-koati-field={field(p, 'cta_label')}>
                    {data.cta.label}
                </a>
            )}
            <div dangerouslySetInnerHTML={{ __html: marked.parse(p.body, { async: false }) as string }} />
        </main>
    );
}
