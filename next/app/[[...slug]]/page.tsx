import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { marked } from 'marked';
import { field } from '@/lib/content-manifest';
import { src } from '@/lib/koati';
import { page as find, pages } from '@/lib/pages';
import { sections } from '@/lib/sections';

type Props = { params: Promise<{ slug?: string[] }> };

const idOf = (slug?: string[]) => (slug?.length ? slug.join('/') : 'index');

export async function generateStaticParams() {
    return (await pages()).map((p) => ({ slug: p.id === 'index' ? [] : p.id.split('/') }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const p = await find(idOf((await params).slug));
    return p ? { title: p.data.title, description: p.data.description } : {};
}

export default async function Page({ params }: Props) {
    const p = await find(idOf((await params).slug));
    if (!p) notFound();
    const { data } = p;

    return (
        <main>
            <header className="inside">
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
            </header>
            {p.body.trim() && <div className="inside" dangerouslySetInnerHTML={{ __html: marked.parse(p.body, { async: false }) as string }} />}
            <sections.Sections of={data.sections} page={data.document ?? p.id} list={data.list} />
        </main>
    );
}
