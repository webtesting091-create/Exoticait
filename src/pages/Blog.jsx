import { useEffect, useRef, useState } from 'react';
import { Link, Routes, Route, useParams, useSearchParams } from 'react-router-dom';
import { WP_BASE_URL } from '../services/api';
import './Blog.css';

const API = `${WP_BASE_URL}/exo/v1/blog`;
const get = (url, signal) => fetch(url, { signal }).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));

/* Same allow-list as the original site: imported colours, classes and inline styles are removed */
const KEEP = 'p br h2 h3 h4 h5 h6 ul ol li strong b em i u a blockquote code pre table thead tbody tr th td img figure figcaption hr sup sub details summary'.split(' ');
const DROP = 'script style form iframe noscript svg object embed template button select textarea video audio'.split(' ');
const ATTRS = { a: ['href'], img: ['src', 'alt', 'width', 'height'], td: ['colspan', 'rowspan'], th: ['colspan', 'rowspan'] };
const BLOCK = 'p,h2,h3,h4,h5,h6,ul,ol,table,blockquote,figure,pre,details,hr';

function tidy(doc, node) {
  [...node.childNodes].forEach((child) => {
    if (child.nodeType === 8 || (child.nodeType === 3 && /^\s*\{[\s\S]*@(context|type)/.test(child.textContent))) return child.remove();
    if (child.nodeType !== 1) return;
    let name = child.tagName.toLowerCase();
    if (DROP.includes(name) || /^\s*\{[\s\S]*@(context|type)/.test(child.textContent)) return child.remove();
    tidy(doc, child);
    if (name === 'h1') name = 'h2';
    else if (!KEEP.includes(name)) {
      if (['div', 'section', 'article'].includes(name) && child.textContent.trim() && !child.querySelector(BLOCK)) name = 'p';
      else return child.replaceWith(...child.childNodes);
    }
    const next = doc.createElement(name);
    (ATTRS[name] || []).forEach((key) => {
      const value = child.getAttribute(key);
      if (value === null) return;
      if ((key === 'href' || key === 'src') && !/^(https?:|mailto:|tel:|\/|#)/i.test(value.trim())) return;
      next.setAttribute(key, value);
    });
    next.append(...child.childNodes);
    child.replaceWith(next);
  });
}

/* Turns "Q: ... +" lines and questions under an FAQ heading into open/close items */
function buildFaq(doc) {
  let inFaq = false;
  const isQuestion = (el) => {
    const t = el.textContent.trim();
    return /^(P|H[2-6])$/.test(el.tagName) && t.length < 220 && (/^Q[:.]/.test(t) || /\?\s*\+$/.test(t) || (inFaq && /\?$/.test(t)));
  };
  const make = (question, answers) => {
    const box = doc.createElement('details');
    const head = doc.createElement('summary');
    head.textContent = question.replace(/^Q[:.]\s*/, '').replace(/\s*\+$/, '');
    box.append(head, ...answers);
    return box;
  };
  let el = doc.body.firstElementChild;
  while (el) {
    const text = el.textContent.trim();
    if (el.tagName === 'H2' && !isQuestion(el)) inFaq = /faq|frequently asked|common questions/i.test(text);
    const joined = text.match(/^Q[:.]\s*([\s\S]+?\?)\s*\+?\s*A[:.]\s*([\s\S]+)$/);
    if (joined) {
      const p = doc.createElement('p');
      p.textContent = joined[2];
      const box = make(joined[1], [p]);
      el.replaceWith(box);
      el = box;
    } else if (el.tagName !== 'DETAILS' && isQuestion(el)) {
      const rest = [];
      let next = el.nextElementSibling;
      while (next && next.tagName !== 'H2' && !isQuestion(next)) { rest.push(next); next = next.nextElementSibling; }
      // After the last question, keep only its first block (and lists) so closing text stays visible
      const answers = next && isQuestion(next) ? rest : rest.filter((n, i) => i === 0 || /^(UL|OL)$/.test(n.tagName));
      if (answers.length) {
        const first = answers[0].firstChild;
        const lead = first && first.nodeType === 1 ? first : answers[0];
        if (/^\s*A[:.]\s*$/.test(lead.textContent) && lead !== answers[0]) lead.remove();
        else if (answers[0].firstChild?.nodeType === 3) answers[0].firstChild.textContent = answers[0].firstChild.textContent.replace(/^\s*A[:.]\s*/, '');
        const box = make(text, answers);
        el.replaceWith(box);
        el = box;
      }
    }
    el = el.nextElementSibling;
  }
}

function cleanHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  tidy(doc, doc.body);
  buildFaq(doc);
  doc.querySelectorAll('table').forEach((t) => {
    const wrap = doc.createElement('div');
    wrap.className = 'xbl-table';
    t.replaceWith(wrap);
    wrap.append(t);
  });
  return doc.body.innerHTML;
}

function Reveal({ children, delay }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`xbl-reveal ${seen ? 'is-seen' : ''}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

function Cta({ text }) {
  return (
    <section className="xbl-cta">
      <svg className="xbl-cta__lines" aria-hidden="true" viewBox="0 0 1440 600" preserveAspectRatio="none">
        <path d="M-20 480C300 380 520 520 820 400S1300 260 1460 300" />
        <path d="M-20 540C360 440 600 580 900 470S1320 340 1460 380" />
      </svg>
      <div className="xbl-cta__inner">
        <h2 className="xbl-cta__title">{text.cta_title}</h2>
        <p>{text.cta_text}</p>
        <div className="xbl-cta__actions">
          <a className="xbl-btn xbl-btn--solid" href={text.cta_btn_link}>{text.cta_btn_text}</a>
          <a className="xbl-btn" href={text.cta_phone_link}>{text.cta_phone_text}</a>
        </div>
      </div>
    </section>
  );
}

function List({ cat, pick }) {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('loading');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    const url = new URL(API);
    url.searchParams.set('page', String(page));
    if (cat) url.searchParams.set('cat', cat);
    get(url, ctrl.signal)
      .then((next) => { setData((old) => (page > 1 && old ? { ...next, items: [...old.items, ...next.items] } : next)); setStatus('ready'); })
      .catch((e) => { if (e?.name !== 'AbortError') setStatus('error'); });
    return () => ctrl.abort();
  }, [cat, page, retry]);

  return (
    <main className="xbl-page">
      <header className="xbl-hero">
        <div className="xbl-wrap xbl-rise">
          <p className="xbl-eyebrow">{data?.text.eyebrow}</p>
          <h1 className="xbl-title">{data?.text.title}</h1>
        </div>
      </header>
      <section className="xbl-wrap">
        {data && (
          <nav className="xbl-tabs" aria-label="Filter articles">
            {[{ slug: '', name: data.text.all_label }, ...data.cats].map((c) => (
              <button key={c.slug} type="button" className="xbl-tab" aria-pressed={cat === c.slug} onClick={() => pick(c.slug)}>{c.name}</button>
            ))}
          </nav>
        )}
        <div className="xbl-grid">
          {data?.items.map((p, i) => (
            <Reveal key={p.slug} delay={(i % 3) * 80}>
              <article className="xbl-card">
                {p.image && <img className="xbl-card__img" src={p.image} alt="" loading="lazy" />}
                <p className="xbl-card__date">{p.date}</p>
                <h2 className="xbl-card__title">{p.title}</h2>
                <p className="xbl-card__excerpt">{p.excerpt}</p>
                <Link className="xbl-link xbl-card__more" to={`/blog/${p.slug}`} aria-label={`Read more: ${p.title}`}>{data.text.read_more} <span className="xbl-card__arrow" aria-hidden="true">→</span></Link>
              </article>
            </Reveal>
          ))}
        </div>
        {status === 'loading' && <p>Loading articles…</p>}
        {status === 'ready' && !data.items.length && <p>No articles here yet.</p>}
        {status === 'error' && <p role="alert">Articles could not load. <button type="button" className="xbl-btn" onClick={() => { setStatus('loading'); setRetry((value) => value + 1); }}>Try again</button></p>}
        {status === 'ready' && page < data.pages && <p className="xbl-more"><button type="button" className="xbl-btn" onClick={() => { setStatus('loading'); setPage((value) => value + 1); }}>{data.text.load_more}</button></p>}
      </section>
      {data && <Cta text={data.text} />}
    </main>
  );
}

function ListRoute() {
  const [params, setParams] = useSearchParams();
  const cat = params.get('cat') ?? '';
  return <List key={cat} cat={cat} pick={(slug) => setParams(slug ? { cat: slug } : {}, { preventScrollReset: true })} />;
}

function Article() {
  const { slug } = useParams();
  const [state, setState] = useState({});
  useEffect(() => {
    const ctrl = new AbortController();
    window.scrollTo(0, 0);
    get(`${API}/${encodeURIComponent(slug)}`, ctrl.signal)
      .then((post) => { setState({ slug, post: { ...post, html: cleanHtml(post.html) } }); document.title = `${post.title} | Exotica`; })
      .catch((error) => { if (error?.name !== 'AbortError') setState({ slug, error }); });
    return () => ctrl.abort();
  }, [slug]);
  const { post, error } = state.slug === slug ? state : {};

  if (!post) return (
    <main className="xbl-page xbl-wrap">
      <p>{!error ? 'Loading article…' : error === 404 ? 'We could not find that article.' : 'This article could not load. Refresh to try again.'}</p>
      <Link className="xbl-link" to="/blog">See all articles</Link>
    </main>
  );
  return (
    <main className="xbl-page">
      <header className="xbl-hero">
        <div className="xbl-wrap xbl-rise">
          <p className="xbl-eyebrow">{post.date}</p>
          <h1 className="xbl-title">{post.title}</h1>
        </div>
      </header>
      <section className="xbl-article xbl-rise">
        {/* Cleaned by cleanHtml above */}
        <div className="xbl-prose" dangerouslySetInnerHTML={{ __html: post.html }} />
        <p><Link className="xbl-link" to="/blog">{post.text.back_label}</Link></p>
      </section>
      <Cta text={post.text} />
    </main>
  );
}

export default function Blog() {
  return (
    <Routes>
      <Route index element={<ListRoute />} />
      <Route path=":slug" element={<Article />} />
    </Routes>
  );
}