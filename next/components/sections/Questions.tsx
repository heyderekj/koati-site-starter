interface Props {
    heading: string;
    items: { question: string; answer: string }[];
    layout?: 'beneath' | 'beside';
    tone?: 'base' | 'alt';
}

export default function Questions({ heading, items = [], layout = 'beneath', tone = 'base' }: Props) {
    return (
        <section className={`band ${tone}`}>
            <div className={`inside ${layout === 'beside' ? 'beside' : ''}`}>
                <h2>{heading}</h2>
                <div className="questions">
                    {items.map((item, i) => (
                        <details key={i}>
                            <summary>{item.question}</summary>
                            <p>{item.answer}</p>
                        </details>
                    ))}
                </div>
            </div>
        </section>
    );
}
