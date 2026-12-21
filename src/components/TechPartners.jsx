import { useEffect, useState } from 'react';
import { WP_BASE_URL } from '../services/api';
import './TechPartners.css';

/* Content comes from the "Exotica Tech Partners" WordPress plugin */
export default function TechPartners() {
  const [data, setData] = useState(null);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${WP_BASE_URL}/exotica/v1/partners?_=${Date.now()}`, { signal: controller.signal, cache: 'no-store', headers: { Accept: 'application/json' } })
      .then(async (response) => {
        const text = await response.text();
        if (!response.ok) throw new Error(`HTTP ${response.status}. Is the Exotica Tech Partners plugin active?`);
        /* Skip any PHP notice or whitespace printed before the JSON */
        const start = text.indexOf('{');
        if (start === -1) throw new Error('The response is not JSON. Check WP_BASE_URL.');
        return JSON.parse(text.slice(start));
      })
      .then((json) => {
        setData(json);
        if (!json.items?.length) setProblem('No logos saved yet. Add them under Tech Partners in WordPress admin.');
      })
      .catch((error) => {
        if (error.name === 'AbortError') return;
        console.error('[TechPartners] failed to load:', error);
        setProblem(error.message);
      });
    return () => controller.abort();
  }, []);

  const items = Array.isArray(data?.items) ? data.items : [];
  if (!items.length) {
    /* The reason is shown only while developing, never on the live site */
    const dev = typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV;
    return dev && problem ? <p className="exo-tp__notice">Technology &amp; Partners: {problem}</p> : null;
  }

  /* Repeat short lists so the slider never shows an empty gap */
  const repeat = Math.ceil(8 / items.length);
  const set = Array.from({ length: repeat }, () => items).flat();
  const duration = set.length * (Number(data.speed) || 4);

  return (
    <section className="exo-tp" aria-label={data.title || 'Technology partners'}>
      <div className="exo-tp__inner">
        {data.title && <h2 className="exo-tp__title disp">{data.title}</h2>}
        <div className="exo-tp__viewport">
          <div className="exo-tp__track" style={{ animationDuration: `${duration}s` }}>
            {[0, 1].map((copy) => (
              <ul className="exo-tp__set" key={copy} aria-hidden={copy === 1 || undefined}>
                {set.map((item, i) => {
                  const extra = copy === 1 || i >= items.length;
                  const logo = <img className="exo-tp__logo" src={item.image_url} alt={extra ? '' : item.name} />;
                  return (
                    <li className={`exo-tp__item${extra ? ' exo-tp__item--extra' : ''}`} key={i} aria-hidden={extra || undefined}>
                      {item.url
                        ? <a href={item.url} target="_blank" rel="noopener noreferrer" tabIndex={extra ? -1 : 0}>{logo}</a>
                        : logo}
                    </li>
                  );
                })}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}