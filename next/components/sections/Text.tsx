import type { RichText } from 'koati-next/rich';

interface Props {
    heading?: string;
    body: RichText;
    layout?: 'beneath' | 'beside';
    tone?: 'base' | 'alt';
}

export default function Text({ heading, body, layout = 'beneath', tone = 'base' }: Props) {
    return (
        <section className={`band ${tone}`}>
            <div className={`inside ${layout === 'beside' ? 'beside' : ''}`}>
                {heading && <h2>{heading}</h2>}
                <div className="rich-text" dangerouslySetInnerHTML={{ __html: body }} />
            </div>
        </section>
    );
}
