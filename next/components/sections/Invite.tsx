interface Props {
    heading: string;
    lede?: string;
    button: string;
    href: string;
    layout?: 'left' | 'centered';
    tone?: 'base' | 'alt';
}

export default function Invite({ heading, lede, button, href, layout = 'left', tone = 'alt' }: Props) {
    return (
        <section className={`band ${tone}`}>
            <div className={`inside ${layout}`}>
                <h2>{heading}</h2>
                {lede && <p className="lede">{lede}</p>}
                <a className="cta" href={href}>
                    {button}
                </a>
            </div>
        </section>
    );
}
