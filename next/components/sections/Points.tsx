interface Point {
    title: string;
    body: string;
}

interface Props {
    heading: string;
    lede?: string;
    items: Point[];
    /** Cards side by side, or a ruled list. */
    layout?: 'cards' | 'list';
    tone?: 'base' | 'alt';
}

export default function Points({ heading, lede, items = [], layout = 'cards', tone = 'base' }: Props) {
    return (
        <section className={`band ${tone}`}>
            <div className="inside">
                <h2>{heading}</h2>
                {lede && <p className="lede">{lede}</p>}
                <div className={`points ${layout}`}>
                    {items.map((item, i) => (
                        <div key={i}>
                            <h3>{item.title}</h3>
                            <p>{item.body}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
