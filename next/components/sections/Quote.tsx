interface Props {
    quote: string;
    name: string;
    role?: string;
    layout?: 'left' | 'centered';
    tone?: 'base' | 'alt';
}

export default function Quote({ quote, name, role, layout = 'left', tone = 'alt' }: Props) {
    return (
        <section className={`band ${tone}`}>
            <figure className={`inside quote ${layout}`}>
                <blockquote>{quote}</blockquote>
                <figcaption>
                    <strong>{name}</strong>
                    {role && <span>{role}</span>}
                </figcaption>
            </figure>
        </section>
    );
}
