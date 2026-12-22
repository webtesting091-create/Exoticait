import { useEffect, useRef, useState } from 'react';
import { Link, Routes, Route, useParams, useSearchParams } from 'react-router-dom';
import './CaseStudies.css';

const BASE = `${import.meta.env.VITE_WP_URL}/?rest_route=/exo/v1`;

function useApi(path) {
  const [state, setState] = useState({ path });
  useEffect(() => {
    const ctrl = new AbortController();
    setState({ path });
    fetch(BASE + path, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data) => setState({ path, data }))
      .catch((error) => { if (error?.name !== 'AbortError') setState({ path, error }); });
    return () => ctrl.abort();
  }, [path]);
  return state.path === path ? state : {};
}

function Reveal({ children, className = '', delay = 0 }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: '0px 0px -40px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`xcs-reveal ${seen ? 'is-seen' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

function AuditCta({ text }) {
  if (!text) return null;
  return (
    <section className="xcs-cta">
      <svg className="xcs-cta__lines" aria-hidden="true" viewBox="0 0 1440 600" preserveAspectRatio="none">
        <path d="M-20 480C300 380 520 520 820 400S1300 260 1460 300" />
        <path d="M-20 540C360 440 600 580 900 470S1320 340 1460 380" />
      </svg>
      <div className="xcs-cta__inner">
        <h2 className="xcs-cta__title">{text.cta_title}</h2>
        <p className="xcs-cta__text">{text.cta_text}</p>
        <div className="xcs-cta__actions">
          <a className="xcs-cta__btn xcs-cta__btn--solid" href={text.cta_btn_link}>{text.cta_btn_text}</a>
          <a className="xcs-cta__btn" href={text.cta_phone_link}>{text.cta_phone_text}</a>
        </div>
      </div>
    </section>
  );
}

function CaseStudies() {
  const { data, error } = useApi('/case-studies');
  const [params, setParams] = useSearchParams();
  const tab = data?.tabs.find((t) => t.slug === params.get('tab'))?.slug;
  const items = data?.items.filter((c) => !tab || c.tabs.includes(tab)) ?? [];
  const pick = (slug) => setParams(slug ? { tab: slug } : {}, { preventScrollReset: true });

  return (
    <main className="xcs-page">
      <header className="xcs-hero">
        <div className="xcs-wrap xcs-rise">
          <p className="xcs-eyebrow">{data?.text.list_eyebrow}</p>
          <h1 className="xcs-title">{data?.text.list_title}</h1>
        </div>
      </header>
      <section className="xcs-wrap">
        {error && <p role="alert">Case studies could not load. Refresh the page to try again.</p>}
        {!data && !error && <p>Loading case studies…</p>}
        {data && (
          <nav className="xcs-tabs" aria-label="Filter case studies">
            {[{ slug: undefined, name: data.text.all_label }, ...data.tabs].map((t) => (
              <button key={t.name} type="button" className="xcs-tab" aria-pressed={tab === t.slug} onClick={() => pick(t.slug)}>{t.name}</button>
            ))}
          </nav>
        )}
        {data && !items.length && <p>No case studies in this filter yet.</p>}
        <div className="xcs-grid xcs-index__grid" key={tab ?? 'all'}>
          {items.map((c, i) => (
            <Reveal key={c.slug} delay={(i % 3) * 80}>
              <article className="xcs-card">
                <h2 className="xcs-index__name">{c.name}</h2>
                <p className="xcs-index__sub">{c.subtitle}</p>
                <ul className="xcs-list xcs-index__points">{c.points.map((p, k) => <li key={k}>{p}</li>)}</ul>
                <Link className="xcs-link xcs-index__more" to={`/case-studies/${c.slug}`} aria-label={`Read more about ${c.name}`}>{data.text.read_more} <span className="xcs-index__arrow" aria-hidden="true">→</span></Link>
              </article>
            </Reveal>
          ))}
        </div>
      </section>
      <AuditCta text={data?.text} />
    </main>
  );
}

// Neighbouring "sub" blocks share one card grid
const group = (blocks) => blocks.reduce((out, b) => {
  const last = out[out.length - 1];
  if (b.t !== 'sub') out.push(b);
  else if (Array.isArray(last)) last.push(b);
  else out.push([b]);
  return out;
}, []);

function Block({ block }) {
  if (Array.isArray(block)) return <div className="xcs-grid">{block.map((s, i) => <article key={i} className="xcs-card"><h3 className="xcs-detail__label">{s.heading}</h3>{s.body.map((l, k) => <p key={k} className="xcs-detail__value">{l}</p>)}</article>)}</div>;
  if (block.t === 'pairs') return <dl className="xcs-grid xcs-detail__pairs">{block.items.map(([label, value], i) => <div key={i} className="xcs-card"><dt className="xcs-detail__label">{label}</dt><dd className="xcs-detail__value">{value}</dd></div>)}</dl>;
  if (block.t === 'list') return <ul className="xcs-list xcs-detail__list">{block.items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
  return <p className="xcs-detail__text">{block.text}</p>;
}

function CaseStudy() {
  const { slug } = useParams();
  const { data, error } = useApi(`/case-studies/${slug}`);
  useEffect(() => { if (data) document.title = `${data.name}: ${data.subtitle} | Exotica`; }, [data]);
  useEffect(() => { window.scrollTo(0, 0); }, [slug]);

  if (!data) return (
    <main className="xcs-page xcs-wrap">
      <p>{!error ? 'Loading case study…' : error === 404 ? 'We could not find that case study.' : 'This case study could not load. Refresh to try again.'}</p>
      <Link className="xcs-link" to="/case-studies">See all case studies</Link>
    </main>
  );

  return (
    <main className="xcs-page" key={slug}>
      <header className="xcs-hero">
        <div className="xcs-wrap xcs-rise">
          <p className="xcs-eyebrow">{data.text.detail_eyebrow}</p>
          <h1 className="xcs-title">{data.name}</h1>
          <p className="xcs-detail__sub">{data.subtitle}</p>
          <dl className="xcs-detail__stats">
            {data.stats.map((s, i) => <div key={i} className="xcs-detail__stat xcs-rise" style={{ animationDelay: `${200 + i * 120}ms` }}><dd className="xcs-disp">{s.value}</dd><dt>{s.label}</dt></div>)}
          </dl>
        </div>
      </header>
      {data.sections.map((s, i) => (
        <section key={i} className={i % 2 ? 'xcs-detail__band' : ''}>
          <Reveal className="xcs-wrap">
            <h2 className="xcs-detail__h2">{s.heading}</h2>
            <div className="xcs-detail__body">{group(s.blocks).map((b, k) => <Block key={k} block={b} />)}</div>
          </Reveal>
        </section>
      ))}
      <div className="xcs-wrap"><Link className="xcs-link" to="/case-studies">← {data.text.back_label}</Link></div>
      <AuditCta text={data.text} />
    </main>
  );
}

export default function CaseStudiesModule() {
  return (
    <Routes>
      <Route index element={<CaseStudies />} />
      <Route path=":slug" element={<CaseStudy />} />
    </Routes>
  );
}