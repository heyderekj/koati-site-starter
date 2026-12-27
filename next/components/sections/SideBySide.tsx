interface Props {
    heading: string;
    body: string;
    button?: string;
    href?: string;
    image: string;
    imageAlt?: string;
    /** Which side the picture is on. */
    layout?: 'picture-right' | 'picture-left';
    tone?: 'base' | 'alt';
}

export default function SideBySide({ heading, body, button, href, image, imageAlt = '', layout = 'picture-right', tone = 'base' }: Props) {
    return (
        <section className={`band ${tone}`}>
            <div className={`inside beside ${layout}`}>
                <div>
                    <h2>{heading}</h2>
                    <p>{body}</p>
                    {button && href && (
                        <a className="cta" href={href}>
                            {button}
                        </a>
                    )}
                </div>
                <img src={image} alt={imageAlt} loading="lazy" />
            </div>
        </section>
    );
}
