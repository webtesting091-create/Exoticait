import { Fragment, useEffect, useRef, useState } from 'react';
import { HOME_API, WP_BASE_URL } from '../services/api';
import './Homepage.css';
import { HeroNetwork, HeroFilm, HeroWord, WorkflowMotion, useSiteMotion } from './HomepageMotion';

/* ------------------------------------------------------------------
   Exotica homepage (no header/footer).
   Markup, classes, inline styles and animations are a 1:1 port of the Lovable homepage (HomeTemplate.tsx).
   All content comes from the WordPress REST API: /wp-json/exotica/v1/home
   API URL priority: window.EXOTICA_API > VITE_WP_HOME_API > HOME_API
------------------------------------------------------------------- */
const ENV = (typeof import.meta !== 'undefined' && import.meta.env) || {};
const configuredApiUrl = ENV.VITE_WP_HOME_API;
export const API_URL =
  (typeof window !== 'undefined' && window.EXOTICA_API) ||
  (configuredApiUrl && !configuredApiUrl.includes('your-wp-site.com') ? configuredApiUrl : HOME_API);

/* Set window.EXOTICA_FILM to override the local transparent hero film. */
const DEFAULT_FILM = (typeof window !== 'undefined' && window.EXOTICA_FILM) || '/exotica-hero-film.mp4';

/* If you use a router, swap <a> for <Link to=...> here */
const A = ({ href, children, ...p }) => <a href={href || '#'} {...p}>{children}</a>;

/* ---------- helpers ---------- */
const str = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v));
const on = (v) => v === true || v === 1 || v === '1' || v === 'true';
const off = (v) => v === false || v === 0 || v === '0' || v === 'false';
const list = (v) => (Array.isArray(v) ? v : []);
const fill = (tpl, map) => str(tpl).replace(/\{(\w+)\}/g, (m, k) => (k in map ? map[k] : m));

/* ---------- shared inline styles (same values as the Lovable site) ---------- */
const G = '#4A7324';
const EB = { margin: '0 0 18px', fontSize: '12px', fontWeight: '700', letterSpacing: '.16em', textTransform: 'uppercase', color: G };
const H2 = { margin: '0', fontSize: 'clamp(36px, 4.4vw, 64px)', lineHeight: '1.02', fontWeight: '800', letterSpacing: '-0.04em' };
const H2_PLAIN = { margin: '0', fontSize: 'clamp(36px, 4.4vw, 64px)', lineHeight: '1.02', fontWeight: '800' };
const LEAD = { margin: '22px 0 0', maxWidth: '620px', fontSize: '17px', lineHeight: '1.65', color: '#4B524A' };
const PAD = 'clamp(72px, 9vw, 120px) clamp(20px, 4vw, 48px)';
const wrap = (padding = PAD, extra = {}) => ({ maxWidth: '1280px', margin: '0 auto', padding, ...extra });
const BTN_HERO = { background: G, color: '#FFFFFF', padding: '18px 30px', fontWeight: '700', fontSize: '15px', borderRadius: '3px', display: 'inline-flex', alignItems: 'center', gap: '10px' };
const BTN_HERO_GHOST = { border: '1px solid rgba(28,28,28,.25)', color: '#1C1C1C', padding: '17px 28px', fontWeight: '600', fontSize: '15px', borderRadius: '3px' };
const BTN_AI = { marginTop: '24px', display: 'inline-flex', background: G, color: '#FFFFFF', padding: '16px 22px', fontSize: '14px', fontWeight: '700', borderRadius: '3px', textAlign: 'center' };
const BTN_CTA = { background: G, color: '#FFFFFF', padding: '18px 26px', fontWeight: '700', fontSize: '15px', borderRadius: '3px' };
const BTN_CTA_GHOST = { border: '1px solid rgba(28,28,28,.3)', color: '#1C1C1C', padding: '17px 26px', fontWeight: '600', fontSize: '15px', borderRadius: '3px' };

const Eyebrow = ({ children, style }) => (children ? <p style={{ ...EB, ...style }}>{children}</p> : null);
const Anchor = ({ id, orig }) => (id && id !== orig ? <span id={id} aria-hidden="true" style={{ display: 'block', height: 0 }} /> : null);
const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
const Ico = ({ d, s = 22, stroke = 'currentColor' }) => (
  <svg aria-hidden="true" width={s} height={s} style={{ flexShrink: 0 }} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const SysArrow = () => (
  <div className="system-arrow" aria-hidden="true" style={{ margin: '8px 0', color: G, fontSize: '20px', lineHeight: '1' }}>
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5"><path pathLength="1" d="M10 2v15m-5-5 5 5 5-5" /></svg>
  </div>
);
/* Text fields added in WP admin via "Add field" are rendered under the card */
const Extras = ({ o, known = [] }) =>
  Object.entries(o || {}).filter(([k, v]) => !known.includes(k) && typeof v === 'string' && v)
    .map(([k, v]) => <p key={k} data-field={k} style={{ margin: '12px 0 0', fontSize: '15px', lineHeight: '1.6', color: '#4B524A' }}>{v}</p>);

/* ---------------- data loading ---------------- */
function useHomeData() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    const c = new AbortController();
    const requestUrl = new URL(API_URL, window.location.href);
    requestUrl.searchParams.set('_', Date.now().toString());
    fetch(requestUrl, { signal: c.signal, cache: 'no-store', headers: { Accept: 'application/json' } })
      .then(async (r) => {
        const text = await r.text();
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const start = text.indexOf('{');
        if (start === -1) throw new Error('Response is not JSON (probably HTML). Check the API URL or the dev proxy.');
        try { return JSON.parse(text.slice(start)); } catch (e) { throw new Error('Response contains invalid JSON.'); }
      })
      .then((json) => {
        const unwrapped = json && typeof json.data === 'object' && json.data && !json.sections_order && !json.hero ? json.data : json;
        const ver = unwrapped && unwrapped.seo ? Number(unwrapped.seo.schema_version) || 0 : 0;
        if (!unwrapped || typeof unwrapped !== 'object' || Array.isArray(unwrapped) || !Object.keys(unwrapped).length) throw new Error('The API returned no content. Check that default-home.json exists in the plugin folder.');
        if (ver < 2) throw new Error('WordPress is still serving the old content format. Install the v2 Exotica Home API plugin (exotica-home-api.php + default-home.json), then open WP admin > Home Page (React) and click Save changes.');
        setData(unwrapped);
      })
      .catch((e) => { if (e.name === 'AbortError') return; console.error('[Homepage] failed to load content:', e); setError(e); });
    return () => c.abort();
  }, []);
  return { data, error };
}

function useLatestBlogPosts() {
  const [posts, setPosts] = useState([]);
  const [error, setError] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${WP_BASE_URL}/wp/v2/posts?per_page=3&_embed&_=${Date.now()}`, {
      signal: controller.signal,
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const result = await response.json();
        if (!Array.isArray(result)) throw new Error('The posts API returned invalid data.');
        return result;
      })
      .then((result) => {
        const plainText = (html) => new DOMParser().parseFromString(str(html), 'text/html').body.textContent.replace(/\s+/g, ' ').trim();
        setPosts(result.map((post) => {
          const terms = (post._embedded?.['wp:term'] || []).flat();
          const category = terms.find((term) => term.taxonomy === 'category')?.name;
          const image = post._embedded?.['wp:featuredmedia']?.[0]?.source_url;
          return {
            title: plainText(post.title?.rendered),
            text: plainText(post.excerpt?.rendered),
            url: post.link,
            date: post.date ? new Date(post.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '',
            category: category || '',
            image_url: image || '',
          };
        }));
      })
      .catch((fetchError) => {
        if (fetchError.name === 'AbortError') return;
        console.error('[Homepage] failed to load blog posts:', fetchError);
        setError(fetchError);
      });
    return () => controller.abort();
  }, []);
  return { posts, error };
}

/* ---------------- typewriter (Lovable LeakTypewriter, lines + prefix WP se) ---------------- */
function LeakTypewriter({ lines, prefix }) {
  const LINES = lines;
  const [text, setText] = useState(LINES[0] || '');
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer; let i = 0; let cur = LINES[0] || '';
    const del = () => {
      if (cur.length) { cur = cur.slice(0, -1); setText(cur); timer = setTimeout(del, 16); }
      else { i = (i + 1) % LINES.length; timer = setTimeout(type, 320); }
    };
    const type = () => {
      const target = LINES[i] || '';
      if (cur.length < target.length) { cur = target.slice(0, cur.length + 1); setText(cur); timer = setTimeout(type, 42); }
      else timer = setTimeout(del, 2200);
    };
    timer = setTimeout(del, 2200);
    return () => clearTimeout(timer);
  }, [LINES.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="rise d1" style={{ marginTop: '30px', maxWidth: '580px', minHeight: '150px', boxSizing: 'border-box' }}>
      <span className="sr-only">{prefix} {LINES[0]}</span>
      <div aria-hidden="true" style={{ fontFamily: "'Manrope', sans-serif", fontSize: 'clamp(20px, 1.9vw, 26px)', lineHeight: '1.3', fontWeight: '800', color: '#1C1C1C' }}>
        <span style={{ color: G }}>{prefix} </span>
        {text}
        <span className="tw-cursor" aria-hidden="true" style={{ display: 'inline-block', width: '3px', height: '1em', marginLeft: '3px', verticalAlign: '-0.12em', background: G }} />
      </div>
    </div>
  );
}

/* ---------------- sections ---------------- */

/* "Built with" strip: lives inside the hero section, as on the Lovable site */
function BuiltWith({ d }) {
  const items = list(d.items);
  if (!items.length) return null;
  return (
    <div className="built-with" style={{ position: 'relative', borderTop: '1px solid #DDE7CF', background: '#FAFCF7' }}>
      <div className="mq" style={{ maxWidth: '1280px', margin: '0 auto', padding: '26px clamp(20px, 4vw, 48px)', display: 'flex', alignItems: 'center', gap: '32px', whiteSpace: 'nowrap', fontSize: '14px', fontWeight: '600', color: '#5B625A' }}>
        <span style={{ flex: 'none', fontSize: '11px', letterSpacing: '.16em', textTransform: 'uppercase', color: G }}>{d.label}</span>
        <div className="built-with-mask" style={{ flex: '1', minWidth: '0', overflow: 'hidden', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)', maskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)' }}>
          <div className="marquee" style={{ display: 'flex', width: 'max-content' }}>
            {[0, 1].map((copy) => (
              <div key={copy} aria-hidden={copy === 1 ? true : undefined} className="built-with-copy" style={{ display: 'flex', alignItems: 'center', gap: '48px', paddingRight: '48px', flex: 'none' }}>
                {items.map((t, i) => {
                  const wordmark = on(t.wordmark);
                  return (
                    <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                      {t.icon_url && <img src={t.icon_url} alt={wordmark ? t.name : ''} style={{ height: `${Number(t.height) || 22}px`, width: 'auto', display: 'block' }} />}
                      {!wordmark && t.name}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Hero({ d, built }) {
  const lines = list(d.title_lines).map(str);
  const lastLine = lines.length - 1;
  const film = d.video_url && on(d.video_alpha) ? d.video_url : DEFAULT_FILM;
  const tw = (list(d.typewriter_lines).length ? list(d.typewriter_lines) : [d.typewriter_text]).map(str).filter(Boolean);
  /* Letter-reveal timing: Operations 80, That 360, Run 480, Themselves 600 (same as Lovable) */
  let at = 80, prev = 0, first = true;
  const nextOffset = (len) => { if (!first) at += Math.max(120, prev * 28); first = false; prev = len; return at; };
  return (
    <section id="top" style={{ position: 'relative', background: '#EEF5E3', color: '#1C1C1C', overflow: 'hidden' }}>
      <div aria-hidden="true" style={{ position: 'absolute', inset: '0', background: 'radial-gradient(ellipse 60% 70% at 78% 45%, rgba(255,255,255,.7), rgba(238,245,227,0) 70%)' }} />
      <HeroNetwork />
      <div style={{ position: 'relative', maxWidth: '1280px', margin: '0 auto', padding: 'clamp(108px, 11vw, 136px) clamp(20px, 4vw, 48px) clamp(48px, 6vw, 72px)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 520px), 1fr))', gap: '48px', alignItems: 'center' }}>
        <div className="hero-copy">
          {d.eyebrow && <div className="rise" style={{ marginBottom: '22px', fontSize: '12px', fontWeight: '700', letterSpacing: '.14em', textTransform: 'uppercase', color: G }}>{d.eyebrow}</div>}
          <h1 aria-label={lines.join(' ')} style={{ margin: '0', fontSize: 'clamp(44px, 6vw, 88px)', lineHeight: '.98', fontWeight: '800', letterSpacing: '-0.045em' }}>
            {lines.map((ln, li) => {
              const words = ln.split(' ').filter(Boolean);
              return (
                <Fragment key={li}>
                  {li > 0 && <br />}
                  {words.map((w, wi) => (
                    <Fragment key={wi}><HeroWord text={w} offset={nextOffset(w.length)} sweep={li === lastLine && wi === words.length - 1} />{wi < words.length - 1 ? ' ' : null}</Fragment>
                  ))}
                </Fragment>
              );
            })}
          </h1>
          {!off(d.typewriter) && tw.length > 0 && <LeakTypewriter lines={tw} prefix={str(d.typewriter_prefix)} />}
          {d.text && <div className="rise d2" style={{ margin: '26px 0 0', maxWidth: '560px', fontSize: 'clamp(17px, 1.35vw, 19px)', lineHeight: '1.65', color: '#4B524A' }}>{d.text}</div>}
          <div className="rise d3" style={{ marginTop: '36px', display: 'flex', flexWrap: 'wrap', gap: '14px' }}>
            {d.primary_label && <A className="btn btnp" href={d.primary_url} style={BTN_HERO}>{d.primary_label}<Arrow /></A>}
            {d.secondary_label && <A className="btn btng" href={d.secondary_url} style={BTN_HERO_GHOST}>{d.secondary_label}</A>}
          </div>
          {d.note_1 && <p style={{ margin: '12px 0 0', fontSize: '13px', lineHeight: '1.5', color: '#4B524A' }}>{d.note_1}</p>}
          {d.note_2 && <p style={{ margin: '6px 0 0', fontSize: '13px', lineHeight: '1.5', color: '#4B524A' }}>{d.note_2}</p>}
          <Extras o={d} known={['eyebrow', 'title_lines', 'typewriter', 'typewriter_prefix', 'typewriter_text', 'typewriter_lines', 'text', 'primary_label', 'primary_url', 'secondary_label', 'secondary_url', 'note_1', 'note_2', 'video_url', 'video_alpha', 'image_url']} />
        </div>
        <div className="rise d2 hero-film-motion" style={{ position: 'relative', width: '100%', maxWidth: '620px', justifySelf: 'center' }}>
          <HeroFilm src={film} poster={d.image_url || undefined} />
        </div>
      </div>
      {built && <BuiltWith d={built} />}
    </section>
  );
}










// ─── homepage.jsx me paste karo: `const REGISTRY = {` se THEEK PEHLE ───
// (useState already import hai, naya import nahi chahiye)

/* Default content = what the screenshot shows. Items 2–6 are placeholder copy: edit freely.
   If the WP API returns data.what_we_do_2, that overrides these defaults. */
const WWD2_DEFAULTS = {
  eyebrow: "What we do",
  title: "Six capabilities. One team accountable for the outcome.",
  intro:
    "Strategy, design, engineering and automation under one roof, so nothing gets lost between vendors.",
  labels: { build: "What we build", problem: "The problem it solves", value: "The value" },
  items: [
    {
      title: "Intelligent Automation",
      kicker: "Workflows",
      build: "End-to-end workflows that move data between your CRM, inbox, payments and documents, without anyone copying and pasting.",
      problem: "Teams losing hours to re-keying data, chasing follow-ups and stitching tools together by hand.",
      value: "Faster turnaround, fewer errors, and people freed up for human work.",
      tags: ["n8n", "Make.com", "Zapier", "Airtable", "Webhooks & APIs"],
      icon_path: "M20 8a8 8 0 0 0-15 1 M4 16a8 8 0 0 0 15-1 M20 3v5h-5 M4 21v-5h5",
    },
    {
      title: "AI Agents & Assistants",
      kicker: "Agents",
      build: "Agents that answer, decide what comes next and act inside your systems.",
      problem: "Repetitive questions and approvals that wait on a person to read, decide and click.",
      value: "Instant responses, consistent decisions, and people only where judgement is needed.",
      tags: ["LangGraph", "LangChain", "Claude", "OpenAI", "MCP"],
      icon_path: "M8 3h8v4H8z M3 17h6v4H3z M15 17h6v4h-6z M12 7v5 M6 17v-5h12v5",
    },
    {
      title: "Custom Software & Platforms",
      kicker: "Software",
      build: "Portals, dashboards and internal platforms built where no off-the-shelf product fits.",
      problem: "Workarounds and spreadsheets that stop scaling as the business grows.",
      value: "One system shaped around how you actually work and compete.",
      tags: ["Python", "Node.js", "React", "Flutter"],
      icon_path: "M8 7l-5 5 5 5 M16 7l5 5-5 5 M14 4l-4 16",
    },
    {
      title: "Web & Mobile Experiences",
      kicker: "Experiences",
      build: "Websites and apps that turn interest into enquiries and customers.",
      problem: "Slow, dated sites and apps that lose visitors before they get in touch.",
      value: "Faster pages, clearer journeys and every enquiry landing in your CRM.",
      tags: ["WordPress", "Shopify", "Next.js", "Flutter"],
      icon_path: "M3 4h18v13H3z M8 21h8 M12 17v4",
    },
    {
      title: "CRM & Revenue Systems",
      kicker: "Revenue",
      build: "CRM setup, pipelines and reporting that connect marketing, sales and billing.",
      problem: "Leads, deals and invoices living in separate tools with no shared view.",
      value: "A clear picture of pipeline and cash, with follow-up that happens on time.",
      tags: ["HubSpot", "Salesforce", "Zoho", "Pipedrive"],
      icon_path: "M4 20V4 M4 20h17 M8 16v-5 M12 16V8 M16 16v-7",
    },
    {
      title: "Search & Growth Marketing",
      kicker: "Growth",
      build: "Search, content and campaigns that make you visible in search engines and AI answers.",
      problem: "Good services that customers never find, or can't tell apart from competitors.",
      value: "More qualified enquiries from people already looking for what you do.",
      tags: ["SEO", "AEO", "GEO", "Google Ads"],
      icon_path: "M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14 M16 16l5 5",
    },
  ],
};

function WhatWeDo2({ d: apiData }) {
  const d = { ...WWD2_DEFAULTS, ...(apiData || {}) };
  const labels = { ...WWD2_DEFAULTS.labels, ...(d.labels || {}) };
  const items = Array.isArray(d.items) && d.items.length ? d.items : WWD2_DEFAULTS.items;
  const [active, setActive] = useState(0);
  const cur = items[active] || items[0];
  const pad = (n) => String(n + 1).padStart(2, "0");

  const onKey = (e, i) => {
    let n = null;
    if (e.key === "ArrowDown") n = (i + 1) % items.length;
    if (e.key === "ArrowUp") n = (i - 1 + items.length) % items.length;
    if (n !== null) {
      e.preventDefault();
      setActive(n);
      document.getElementById(`wwd2-tab-${n}`)?.focus();
    }
  };

  return (
    <section className="wwd2" id="what-we-do-2" aria-labelledby="wwd2-title">
      <div className="wwd2__inner">
        <header className="wwd2__head">
          <div>
            <p className="wwd2__eyebrow">{d.eyebrow}</p>
            <h2 className="wwd2__title" id="wwd2-title">{d.title}</h2>
          </div>
          <p className="wwd2__intro">{d.intro}</p>
        </header>

        <div className="wwd2__body">
          <div className="wwd2__list" role="tablist" aria-orientation="vertical">
            {items.map((it, i) => (
              <button
                key={i}
                id={`wwd2-tab-${i}`}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-controls="wwd2-panel"
                tabIndex={i === active ? 0 : -1}
                className={"wwd2__tab" + (i === active ? " is-active" : "")}
                onClick={() => setActive(i)}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onKeyDown={(e) => onKey(e, i)}
              >
                <span className="wwd2__num" aria-hidden="true">{pad(i)}</span>
                <span className="wwd2__ico" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d={it.icon_path} />
                  </svg>
                </span>
                <span className="wwd2__name">{it.title}</span>
                <span className="wwd2__arrow" aria-hidden="true">→</span>
              </button>
            ))}
          </div>

          <div className="wwd2__panel" id="wwd2-panel" role="tabpanel" aria-labelledby={`wwd2-tab-${active}`}>
            <svg className="wwd2__rings" viewBox="0 0 200 200" aria-hidden="true">
              <circle cx="150" cy="50" r="30" />
              <circle cx="150" cy="50" r="55" />
              <circle cx="150" cy="50" r="80" />
              <circle cx="150" cy="50" r="105" />
            </svg>

            <span className="wwd2__badge" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={cur.icon_path} />
              </svg>
            </span>
            <p className="wwd2__kicker">{pad(active)} · {cur.kicker}</p>
            <h3 className="wwd2__ptitle">{cur.title}</h3>

            <dl className="wwd2__facts">
              <div><dt>{labels.build}</dt><dd>{cur.build}</dd></div>
              <div><dt>{labels.problem}</dt><dd>{cur.problem}</dd></div>
              <div><dt>{labels.value}</dt><dd>{cur.value}</dd></div>
            </dl>

            {Array.isArray(cur.tags) && cur.tags.length > 0 && (
              <ul className="wwd2__tags">
                {cur.tags.map((t, k) => <li key={k}>{t}</li>)}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}









function Problems({ d }) {
  return (
    <section id="services" style={{ background: '#FFFFFF' }}>
      <Anchor id={d.anchor} orig="services" />
      <div style={wrap('clamp(72px, 9vw, 120px) clamp(20px, 4vw, 48px) clamp(64px, 8vw, 110px)')}>
        <div className="rv" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '24px 48px', marginBottom: '56px' }}>
          <div style={{ maxWidth: '720px' }}>
            <Eyebrow>{d.eyebrow}</Eyebrow>
            <h2 style={{ ...H2, color: '#1C1C1C' }}>{d.title}</h2>
          </div>
          {d.text && <p style={{ margin: '0', maxWidth: '380px', fontSize: '16px', lineHeight: '1.65', color: '#4B524A' }}>{d.text}</p>}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 460px), 1fr))', gap: '20px' }}>
          {list(d.items).map((c, i) => {
            const tag = str(c.tag || c.badge);
            return (
              <div key={i} className="row rv" style={{ background: '#FFFFFF', border: '1px solid #E1E7D8', borderRadius: '4px', padding: 'clamp(26px, 3vw, 38px)' }}>
                {c.image_url && <img src={c.image_url} alt="" loading="lazy" style={{ display: 'block', width: '100%', maxHeight: '240px', objectFit: 'cover', marginBottom: '20px' }} />}
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '16px' }}>
                  <span className="disp" style={{ fontSize: '13px', fontWeight: '700', color: G }}>{c.num || String(i + 1).padStart(2, '0')}</span>
                  <h3 className="disp rt" style={{ margin: '0', fontSize: 'clamp(22px, 2.2vw, 28px)', fontWeight: '700', letterSpacing: '-0.02em', color: '#1C1C1C', transition: 'color .3s ease' }}>{c.title}</h3>
                </div>
                <p style={{ margin: '14px 0 0', fontSize: '16px', lineHeight: '1.6', color: '#4B524A' }}>{c.text}</p>
                {(c.build_text || tag) && (
                  <div style={{ marginTop: '22px', paddingTop: '18px', borderTop: '1px solid #E1E7D8' }}>
                    <p style={{ margin: '0 0 6px', fontSize: '12px', fontWeight: '700', letterSpacing: '.12em', textTransform: 'uppercase', color: G, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                      {d.build_label || 'What we build'}
                      {tag && <span style={{ border: `1px solid ${G}`, borderRadius: '999px', padding: '2px 8px', fontSize: '10px', letterSpacing: '0', textTransform: 'none', background: tag.includes('AI') ? G : 'transparent', color: tag.includes('AI') ? '#FFFFFF' : G }}>{tag}</span>}
                    </p>
                    <p style={{ margin: '0', fontSize: '16px', lineHeight: '1.6', color: '#3A403A' }}>{c.build_text}</p>
                  </div>
                )}
                {c.link_label && <A className="navl" href={c.link_url} style={{ display: 'inline-block', marginTop: '18px', color: G, fontWeight: '700', fontSize: '15px' }}>{c.link_label}</A>}
                <Extras o={c} known={['num', 'title', 'text', 'tag', 'badge', 'build_text', 'image_url', 'link_label', 'link_url']} />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const normStep = (s) => (Array.isArray(s) ? { title: s[0], text: s[1], tag: s[2] } : s || {});

function AiAction({ d }) {
  const tabs = list(d.tabs);
  const [a, setA] = useState(0);
  const [k, setK] = useState(0);
  if (!tabs.length) return null;
  const t = tabs[Math.min(a, tabs.length - 1)];
  const steps = list(t.steps).map(normStep);
  return (
    <section id="ai" style={{ background: '#EEF5E3', color: '#1C1C1C', position: 'relative', overflow: 'hidden' }}>
      <Anchor id={d.anchor} orig="ai" />
      <svg aria-hidden="true" style={{ position: 'absolute', inset: '0', width: '100%', height: '100%', opacity: '.5' }}>
        <defs><pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1.1" fill="#6E9B3A" opacity=".28" /></pattern></defs>
        <rect width="100%" height="100%" fill="url(#dots)" />
      </svg>
      <div style={wrap(PAD, { position: 'relative' })}>
        <div className="rv" style={{ maxWidth: '820px' }}>
          <Eyebrow>{d.eyebrow}</Eyebrow>
          <h2 style={H2}>{d.title}</h2>
          {d.text && <p style={LEAD}>{d.text}</p>}
        </div>
        <div style={{ marginTop: '56px', display: 'flex', flexWrap: 'wrap', gap: '40px' }}>
          <div role="tablist" aria-label={d.tablist_label || d.title} style={{ flex: '1 1 280px', maxWidth: '360px', display: 'flex', flexDirection: 'column' }}>
            {tabs.map((x, i) => (
              <button key={i} className="tab tabd" type="button" role="tab" aria-selected={i === a} onClick={() => { if (i !== a) { setA(i); setK(k + 1); } }}
                style={{ textAlign: 'left', background: i === a ? '#FFFFFF' : 'transparent', color: i === a ? '#1C1C1C' : '#5B625A', border: 'none', borderLeft: `2px solid ${i === a ? '#6E9B3A' : '#C9DBB2'}`, padding: '18px 20px', font: 'inherit', fontSize: '16px', fontWeight: '600', cursor: 'pointer' }}>
                <span className="sc-interp">{x.label}</span>
              </button>
            ))}
          </div>
          <div data-card="" style={{ flex: '999 1 560px', minWidth: '0', background: '#FFFFFF', border: '1px solid #D5E2C3', boxShadow: '0 20px 50px rgba(74,115,36,.08)', padding: 'clamp(28px, 3.4vw, 48px)', borderRadius: '4px' }}>
            <div className={k % 2 ? 'swb' : 'swa'}>
              {t.before && <p style={{ margin: '0', fontSize: '14px', lineHeight: '1.6', color: '#5B625A' }}><span style={{ color: '#9A4F33', fontWeight: '600' }}>{d.before_label || 'Before:'}</span>{' '}<span className="sc-interp">{t.before}</span></p>}
              {steps.length > 0 && <>
                <p style={{ margin: '28px 0 12px', fontSize: '12px', fontWeight: '700', color: G }}>{d.workflow_label || 'Example workflow'}</p>
                <WorkflowMotion name={t.label} style={{ marginTop: '0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0', position: 'relative' }}>
                  {steps.map((s, i) => (
                    <div key={i} className="workflow-step" data-tag={s.tag} style={{ position: 'relative', padding: '0 18px 0 0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0', marginBottom: '16px' }}>
                        <span className="disp workflow-circle" style={{ width: '38px', height: '38px', flex: 'none', border: '1.5px solid #6E9B3A', background: s.tag === 'AI' ? '#6E9B3A' : '#FFFFFF', color: s.tag === 'AI' ? '#FFFFFF' : G, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', fontWeight: '800', borderRadius: '50%' }}><span className="sc-interp">{i + 1}</span></span>
                        <svg height="2" style={{ flex: '1', minWidth: '20px' }} aria-hidden="true"><line className="flow" x1="0" y1="1" x2="400" y2="1" stroke="#9DBE6E" strokeWidth="2" /></svg>
                      </div>
                      <p style={{ margin: '0', fontSize: '12px', fontWeight: '700', letterSpacing: '.12em', textTransform: 'uppercase', color: G }}>
                        <span className="sc-interp">{s.title}</span>
                        {s.tag && <span className="workflow-tag" style={{ display: 'inline-block', marginLeft: '6px', border: `1px solid ${G}`, borderRadius: '999px', padding: '2px 6px', fontSize: '10px', letterSpacing: '0', textTransform: 'none', color: G }}>{s.tag}</span>}
                      </p>
                      <p style={{ margin: '6px 0 0', fontSize: '15px', lineHeight: '1.5', color: '#3A403A' }}><span className="sc-interp">{s.text}</span></p>
                    </div>
                  ))}
                </WorkflowMotion>
              </>}
              {t.outcome && (
                <div style={{ marginTop: '40px', paddingTop: '28px', borderTop: '1px solid #E1E7D8', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '20px' }}>
                  <div>
                    <p style={{ margin: '0', fontSize: '12px', fontWeight: '700', letterSpacing: '.12em', textTransform: 'uppercase', color: G }}>{d.outcome_label || 'The outcome'}</p>
                    <p className="disp" style={{ margin: '8px 0 0', fontSize: 'clamp(22px, 2.2vw, 30px)', fontWeight: '800', letterSpacing: '-0.02em' }}><span className="sc-interp">{t.outcome}</span></p>
                  </div>
                </div>
              )}
              {(t.build_text || t.link_url || d.cta_label) && (
                <div style={{ marginTop: '28px' }}>
                  {t.build_text && <>
                    <p style={{ margin: '0 0 8px', fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', color: G }}>{d.build_label || 'What we build'}</p>
                    <p style={{ margin: '0', fontSize: '16px', lineHeight: '1.65', color: '#4B524A' }}>{t.build_text}</p>
                  </>}
                  {t.link_url && <p style={{ margin: '16px 0 0', fontSize: '15px', color: G, fontWeight: '700' }}><A className="navl" href={t.link_url}>{t.link_label || `${d.link_prefix || 'See how we help'} ${t.label}`}</A></p>}
                  {d.cta_label && <A className="btn btnp" href={d.cta_url} style={BTN_AI}>{d.cta_label}</A>}
                </div>
              )}
              <Extras o={t} known={['label', 'before', 'steps', 'outcome', 'build_text', 'link_label', 'link_url', 'image_url']} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* "One connected system" diagram */
const TOOL_ICONS = ['M3 5h18v14H3z M3 5l9 7 9-7', 'M6 3h12v18H6z M9 7h6 M9 11h2 M13 11h2 M9 15h2 M13 15h2', 'M3 7h18v14H3z M8 7V3h8v4 M3 12h18 M10 12v3h4v-3', 'M3 3h18v18H3z M3 9h18 M3 15h18 M9 3v18 M15 3v18'];
function System({ d }) {
  const h3 = { margin: '0 0 8px', fontSize: '13px', lineHeight: '1.3', fontWeight: '700' };
  const tools = list(d.tools);
  const people = list(d.people);
  return (
    <section id="system" style={{ background: '#FFFFFF', color: '#1C1C1C' }}>
      <Anchor id={d.anchor} orig="system" />
      <div style={wrap('clamp(48px, 5vw, 72px) clamp(20px, 4vw, 48px)')}>
        <div className="rv" style={{ maxWidth: '900px', margin: '0 auto', textAlign: 'center' }}>
          <Eyebrow>{d.eyebrow}</Eyebrow>
          <h2 style={H2_PLAIN}>{d.title}</h2>
          {d.text && <p style={{ ...LEAD, margin: '12px auto 0', maxWidth: '780px' }}>{d.text}</p>}
        </div>
        <div className="system-sequence" style={{ margin: '28px auto 0', maxWidth: '1040px', textAlign: 'center' }}>
          <h3 style={h3}>{d.tools_title}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: '16px' }}>
            {tools.map((t, i) => <div className="system-tool" key={i} style={{ border: '1px solid #D5E2C3', borderRadius: '6px', padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontSize: '16px', fontWeight: '700', lineHeight: '1.5' }}><Ico d={t.icon_path || TOOL_ICONS[i % 4]} s={20} stroke={G} />{t.label}</div>)}
          </div>
          <SysArrow />
          <div className="system-ai" style={{ background: '#EEF5E3', border: '1px solid #D5E2C3', padding: '14px', borderRadius: '6px' }}>
            <h3 style={h3}>{d.ai_title}</h3>
            <p style={{ margin: '0', fontSize: '16px', lineHeight: '1.6' }}>{d.ai_text}</p>
          </div>
          <SysArrow />
          <h3 style={h3}>{d.record_title}</h3>
          <div className="system-record" style={{ background: G, color: '#FFFFFF', padding: '14px', borderRadius: '6px' }}>
            <p style={{ margin: '0', fontSize: '18px', lineHeight: '1.4', fontWeight: '800' }}>{d.record_headline}</p>
            <p style={{ margin: '10px 0 0', fontSize: '16px', lineHeight: '1.5' }}>{d.record_status}</p>
          </div>
          <SysArrow />
          <h3 style={h3}>{d.people_title}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: '10px' }}>
            {people.map((p, i) => <div className="system-person" key={i} style={{ background: '#EEF5E3', borderRadius: '6px', padding: '16px' }}><h4 style={{ margin: '0', color: G, fontSize: '18px', lineHeight: '1.4', fontWeight: '800' }}>{p.role}</h4><p style={{ margin: '6px 0 0', fontSize: '16px', lineHeight: '1.6', whiteSpace: 'pre-line' }}>{p.text}</p></div>)}
          </div>
          {d.note && <p style={{ margin: '14px 0 0', fontSize: '12px', fontWeight: '700', color: G }}>{d.note}</p>}
        </div>
      </div>
    </section>
  );
}

function Work({ d }) {
  return (
    <section id="work" style={{ background: '#F7F6F1' }}>
      <Anchor id={d.anchor} orig="work" />
      <div style={wrap()}>
        <div className="rv" style={{ maxWidth: '760px', marginBottom: '48px' }}>
          <Eyebrow>{d.eyebrow}</Eyebrow>
          <h2 style={H2_PLAIN}>{d.title}</h2>
          {d.text && <p style={LEAD}>{d.text}</p>}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 440px), 1fr))', gap: '24px' }}>
          {list(d.items).map((w, i) => (
            <article key={i} className="row rv" style={{ background: '#FFFFFF', border: '1px solid #E1E7D8', borderRadius: '4px', padding: '32px' }}>
              {w.image_url && <img src={w.image_url} alt="" loading="lazy" style={{ display: 'block', width: '100%', maxHeight: '240px', objectFit: 'cover', marginBottom: '20px' }} />}
              <h3 className="rt" style={{ margin: '0', fontSize: '26px', color: '#1C1C1C', transition: 'color .3s ease' }}>{w.name}</h3>
              <p style={{ margin: '12px 0 0', fontSize: '13px', color: G }}>{w.category}</p>
              <p style={{ margin: '22px 0 0', fontSize: '16px', lineHeight: '1.65', color: '#4B524A' }}>{w.text}</p>
              <Extras o={w} known={['name', 'category', 'text', 'image_url']} />
            </article>
          ))}
        </div>
        {d.also_built && <p className="rv" style={{ margin: '28px 0 0', fontSize: '14px', color: '#4B524A' }}>{d.also_built}</p>}
        {d.link_label && <p className="rv" style={{ margin: '16px 0 0', fontSize: '15px' }}><A className="navl" href={d.link_url} style={{ color: G, fontWeight: '700' }}>{d.link_label}</A></p>}
      </div>
    </section>
  );
}

function Clients({ d }) {
  const items = list(d.items);
  if (!items.length) return null;
  return (
    <section id={d.anchor || 'client-stories'} style={{ background: '#FFFFFF' }}>
      <div style={wrap('72px clamp(20px, 4vw, 48px)')}>
        <h2 className="rv page-h2">{d.title}</h2>
        <div className="page-grid" style={{ marginTop: '28px' }}>
          {items.map((q, i) => (
            <figure key={i} className="row rv page-card" style={{ margin: '0' }}>
              <blockquote style={{ margin: '0', fontSize: '17px', lineHeight: '1.65', color: '#3A403A' }}>{q.quote}</blockquote>
              <figcaption style={{ marginTop: '18px', fontSize: '14px', color: '#4B524A' }}>
                <strong style={{ display: 'block', color: '#1C1C1C' }}>{q.name || q.author}</strong>
                {[q.role, q.company].filter(Boolean).join(', ')}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

const TM_DEFAULTS = {
  eyebrow: '09 · What our clients say',
  autoplay: true,
  items: [{
    quote: '[Add a verified client testimonial here. Keep it specific: the problem, what Exotica built and what changed.]',
    name: '[Client name]',
    role: '[Title, Company]',
    project: '[Project]',
    image_url: '',
  }],
};

function Testimonials({ d: apiData }) {
  const d = { ...TM_DEFAULTS, ...(apiData || {}) };
  const items = list(d.items).length ? list(d.items) : TM_DEFAULTS.items;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const idx = Math.min(i, items.length - 1);
  const t = items[idx] || {};
  const autoplay = !(d.autoplay === false || d.autoplay === 0 || d.autoplay === '0' || d.autoplay === 'false');

  useEffect(() => {
    if (!autoplay || paused || items.length < 2) return undefined;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setInterval(() => setI((n) => (n + 1) % items.length), 7000);
    return () => clearInterval(id);
  }, [autoplay, paused, items.length]);

  const initial = (str(t.name).match(/[A-Za-z0-9]/) || ['A'])[0].toUpperCase();
  const sub = [t.role, t.project].filter(Boolean).join(' · ');

  return (
    <section id={d.anchor || 'testimonials'} className="tm" aria-roledescription="carousel" aria-label={str(d.eyebrow) || 'Testimonials'}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="tm__inner">
        {d.eyebrow && <p className="tm__eyebrow">{d.eyebrow}</p>}
        <svg className="tm__mark" width="64" height="56" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M10 11H6.5C6.8 8.5 8 7.3 10 7V4C6 4.4 3.5 7 3.5 11.5V19H10V11Z M20.5 11H17c.3-2.5 1.5-3.7 3.5-4V4C16.5 4.4 14 7 14 11.5V19h6.5v-8Z" />
        </svg>
        <figure className="tm__slide" key={idx} aria-live={paused ? 'polite' : 'off'}>
          <blockquote className="tm__quote disp">{t.quote}</blockquote>
          <figcaption className="tm__foot">
            <div className="tm__who">
              {t.image_url
                ? <img className="tm__avatar" src={t.image_url} alt="" loading="lazy" />
                : <span className="tm__avatar tm__avatar--letter disp" aria-hidden="true">{initial}</span>}
              <span>
                <strong className="tm__name">{t.name}</strong>
                {sub && <span className="tm__sub">{sub}</span>}
              </span>
            </div>
            {items.length > 1 && (
              <div className="tm__dots" role="group" aria-label="Choose testimonial">
                {items.map((_, k) => (
                  <button key={k} type="button" className={'tm__dot' + (k === idx ? ' is-on' : '')} aria-label={`Testimonial ${k + 1} of ${items.length}`} aria-current={k === idx ? 'true' : undefined} onClick={() => setI(k)} />
                ))}
              </div>
            )}
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

function Process({ d }) {
  const steps = list(d.steps);
  const tlRef = useRef(null);
  const [tl, setTl] = useState(0);
  const [cur, setCur] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const el = tlRef.current; if (!el) return;
      const r = el.getBoundingClientRect(), vh = window.innerHeight || 800;
      const v = Math.max(0, Math.min(1, (vh * 0.75 - r.top) / Math.max(1, r.height * 0.6)));
      setTl((p) => (Math.abs(v - p) > 0.01 ? v : p));
    };
    const t = setTimeout(onScroll, 80);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { clearTimeout(t); window.removeEventListener('scroll', onScroll); };
  }, []);
  return (
    <section id={d.anchor || undefined} style={{ background: '#EEF5E3', color: '#1C1C1C' }}>
      <div style={wrap()}>
        <div className="rv" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '24px', marginBottom: '64px' }}>
          <div style={{ maxWidth: '720px' }}><Eyebrow>{d.eyebrow}</Eyebrow><h2 style={H2}>{d.title}</h2></div>
        </div>
        <div ref={tlRef} style={{ position: 'relative' }}>
          <div aria-hidden="true" className="tl-line" style={{ position: 'absolute', left: '24px', right: '24px', top: '23px', height: '2px', background: '#C9DBB2', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: Math.round(tl * 100) + '%', background: G, transition: 'width .25s linear' }} />
          </div>
          <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '36px 24px' }}>
            {steps.map((s, i) => {
              const isOn = i === cur, reached = tl >= i / Math.max(1, steps.length - 1) - 0.001;
              return (
                <button key={i} className="work-step" type="button" onClick={() => setCur(i)} style={{ textAlign: 'left', background: 'transparent', border: 'none', padding: '0', color: 'inherit', font: 'inherit', cursor: 'pointer' }}>
                  <span className="disp" style={{ width: '48px', height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: isOn ? '#6E9B3A' : reached ? '#DCEBC8' : '#FFFFFF', color: isOn ? '#FFFFFF' : G, border: `1.5px solid ${reached ? G : '#9DBE6E'}`, fontSize: '14px', fontWeight: '800', borderRadius: '50%', transition: 'background-color .4s ease, border-color .4s ease, color .4s ease, transform .4s ease', transform: reached ? 'scale(1.06)' : 'scale(1)' }}><span className="sc-interp">{String(i + 1).padStart(2, '0')}</span></span>
                  <span className="disp" style={{ display: 'block', marginTop: '22px', fontSize: '22px', fontWeight: '800', letterSpacing: '-0.01em', color: isOn ? G : '#1C1C1C' }}><span className="sc-interp">{s.title || s.name}</span></span>
                  <span style={{ display: 'block', marginTop: '8px', fontSize: '14px', lineHeight: '1.55', color: '#4B524A' }}><span className="sc-interp">{s.text}</span></span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function Why({ d }) {
  return (
    <section id="about" style={{ background: '#1C1C1C', color: '#F5F6EF' }}>
      <Anchor id={d.anchor} orig="about" />
      <div style={wrap(PAD, { display: 'flex', flexWrap: 'wrap', gap: '56px 80px' })}>
        <div className="rv" style={{ flex: '1 1 340px', maxWidth: '460px' }}>
          <Eyebrow style={{ color: '#A9C97F' }}>{d.eyebrow}</Eyebrow>
          <h2 style={{ ...H2, fontSize: 'clamp(36px, 4.2vw, 60px)' }}>{d.title}</h2>
          {d.text && <p style={{ margin: '24px 0 0', fontSize: '16px', lineHeight: '1.65', color: '#B9BDB6' }}>{d.text}</p>}
          {(d.badge_bold || d.badge_text) && (
            <div style={{ marginTop: '32px', display: 'inline-flex', alignItems: 'center', gap: '14px', border: '1px solid rgba(169,201,127,.35)', background: 'rgba(255,255,255,.04)', padding: '14px 18px', borderRadius: '3px' }}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#A9C97F" strokeWidth="1.6" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></svg>
              <span style={{ fontSize: '14px', color: '#F5F6EF' }}><strong>{d.badge_bold}</strong>{d.badge_bold && d.badge_text ? ' ' : ''}{d.badge_text}</span>
            </div>
          )}
        </div>
        <div style={{ flex: '999 1 520px', minWidth: '0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', columnGap: '48px' }}>
          {list(d.points).map((p, i) => (
            <div key={i} className="about-point" style={{ padding: '28px 0', borderTop: '1px solid rgba(255,255,255,.12)' }}>
              <p className="disp" style={{ margin: '0', fontSize: '14px', fontWeight: '800', color: '#A9C97F' }}><span className="sc-interp">{'0' + (i + 1)}</span></p>
              <h3 style={{ margin: '10px 0 0', fontSize: '22px', fontWeight: '800', letterSpacing: '-0.015em' }}><span className="sc-interp">{p.title}</span></h3>
              <p style={{ margin: '10px 0 0', fontSize: '15px', lineHeight: '1.6', color: '#B9BDB6' }}><span className="sc-interp">{p.text}</span></p>
              <Extras o={p} known={['title', 'text']} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ROI calculator: Lovable formula and 400 ms number tween; labels and presets come from WP */
function useTween(target) {
  const [v, setV] = useState(target);
  const cur = useRef(target);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { cur.current = target; setV(target); return; }
    const from = cur.current, t0 = performance.now(); let f = 0;
    const tick = (now) => {
      const p = Math.min(1, Math.max(0, (now - t0) / 400)), e = 1 - (1 - p) ** 3;
      cur.current = from.map((x, i) => x + (target[i] - x) * e); setV(cur.current);
      if (p < 1) f = requestAnimationFrame(tick);
    };
    f = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(f);
  }, [target.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}

function Roi({ d }) {
  const inds = list(d.industries);
  const currencies = [...new Set(['USD', ...list(d.currencies).map(str).filter(Boolean)])];
  const tasksFor = (i) => list((inds[i] && inds[i].tasks) || d.default_tasks).map((t) => ({ label: str(t.label), on: true, hours: Math.max(0, Number(t.hours) || 0) }));
  const [ii, setIi] = useState(0);
  const [cur, setCur] = useState(currencies[0]);
  const [tasks, setTasks] = useState(() => tasksFor(0));
  const [rate, setRate] = useState(Number(d.default_cost_per_hour) || 35);
  const [errs, setErrs] = useState(0), [avg, setAvg] = useState(0), [budget, setBudget] = useState(0);
  const nn = (n) => (Number.isFinite(n) ? Math.max(0, n) : 0);
  const num = (fn) => (e) => fn(nn(Number(e.target.value)));
  const setTask = (i, patch) => setTasks((ts) => ts.map((t, k) => (k === i ? { ...t, ...patch } : t)));
  const hrs = tasks.filter((t) => t.on).reduce((s, t) => s + t.hours, 0);
  const base = hrs * rate * 52 + errs * avg * 12;
  const factors = (list(d.factors).length ? list(d.factors) : [40, 60, 75]).map(Number);
  const vals = factors.map((f) => (base * f) / 100);
  const back = (hrs * (Number(d.hours_back_factor) || 60)) / 100;
  const [c0, c1, c2, hb] = useTween([...vals, back]);
  const labels = list(d.scenario_labels).length ? list(d.scenario_labels) : ['Conservative', 'Likely', 'Strong'];
  const money = (n) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(n);
  const pickIndustry = (i) => { setIi(i); setTasks(tasksFor(i)); };
  let payback = d.payback_default;
  if (budget > 0 && base > 0 && vals[0] > 0 && vals[2] > 0) {
    const lo = Math.max(1, budget / (vals[2] / 12)), hi = Math.max(1, budget / (vals[0] / 12));
    payback = fill(d.payback_text, { low: lo.toFixed(1), high: hi.toFixed(1), budget: money(budget) });
  }
  const body = [`Industry: ${(inds[ii] || {}).name || ''}`, `Currency: ${cur}`, `Estimated yearly range: ${vals[0].toFixed(2)} to ${vals[2].toFixed(2)} ${cur}`, `Likely yearly figure: ${vals[1].toFixed(2)} ${cur}`].join('\n');
  const mailto = `mailto:${d.audit_email}?subject=${encodeURIComponent(d.audit_subject || 'Free AI Audit')}&body=${encodeURIComponent(body)}`;
  return (
    <section id="roi" style={{ background: '#FFFFFF' }}>
      <Anchor id={d.anchor} orig="roi" />
      <div style={wrap()}>
        <div className="rv" style={{ marginBottom: '40px' }}>
          <h2 style={H2_PLAIN}>{d.title}</h2>
          {d.text && <p style={LEAD}>{d.text}</p>}
        </div>
        <div className="roi-calculator">
          <div className="roi-inputs">
            <div className="roi-fields">
              <label>{d.industry_label}<select aria-label={d.industry_label} value={ii} onChange={(e) => pickIndustry(Number(e.target.value))}>{inds.map((x, i) => <option key={i} value={i}>{x.name}</option>)}</select></label>
              <label>{d.currency_label}<select aria-label={d.currency_label} value={cur} onChange={(e) => setCur(e.target.value)}>{currencies.map((c) => <option key={c}>{c}</option>)}</select></label>
            </div>
            <p className="roi-note">{d.note}</p>
            <div className="roi-tasks">
              {tasks.map((t, i) => (
                <div className="roi-task" key={i}>
                  <label className="roi-check"><input type="checkbox" checked={t.on} onChange={(e) => setTask(i, { on: e.target.checked })} /><span>{t.label}</span></label>
                  <label className="roi-hours">{d.hours_label}<input type="number" min="0" step="0.5" aria-label={`${t.label} ${d.hours_label}`} value={t.hours} disabled={!t.on} onChange={(e) => setTask(i, { hours: nn(Number(e.target.value)) })} /></label>
                </div>
              ))}
            </div>
            <div className="roi-fields">
              <label>{d.cost_label}<input type="number" min="0" value={rate} onChange={num(setRate)} /></label>
              <label>{d.errors_label}<input type="number" min="0" value={errs} onChange={num(setErrs)} /></label>
              <label>{d.error_cost_label}<input type="number" min="0" value={avg} onChange={num(setAvg)} /></label>
              <label>{d.budget_label}<input type="number" min="0" value={budget} onChange={num(setBudget)} /></label>
            </div>
          </div>
          <div className="roi-output" aria-live="polite">
            <p className="roi-currency">{cur}</p>
            <h3>{d.output_title}</h3>
            <p className="roi-range">{money(c0)} – {money(c2)}</p>
            <p>{fill(d.likely_text, { likely: money(c1), hours: Number(hb.toFixed(1)) })}</p>
            <div className="roi-bars">
              {[c0, c1, c2].map((v, i) => (
                <div key={i}><div className="roi-bar-label"><span>{labels[i]}</span><strong>{money(v)}</strong></div><div className="roi-track"><div className={`roi-bar roi-bar-${factors[i]}`} style={{ width: factors[i] + '%' }} /></div></div>
              ))}
            </div>
            <p>{payback}</p>
            <details><summary>{d.formula_title}</summary><div className="roi-formulas">{list(d.formula_notes).map((n, i) => <p key={i}>{n}</p>)}</div></details>
            <A className="btn btnp roi-audit" href={mailto}>{d.audit_label}</A>
          </div>
        </div>
      </div>
    </section>
  );
}

function Faq({ d }) {
  const [open, setOpen] = useState(0);
  return (
    <section id={d.anchor || undefined} style={{ background: '#F7F6F1' }}>
      <div style={wrap('clamp(72px, 9vw, 110px) clamp(20px, 4vw, 48px)', { display: 'flex', flexWrap: 'wrap', gap: '48px 80px' })}>
        <div className="rv" style={{ flex: '1 1 300px', maxWidth: '400px' }}>
          <Eyebrow>{d.eyebrow}</Eyebrow>
          <h2 style={{ ...H2, fontSize: 'clamp(34px, 3.8vw, 54px)', lineHeight: '1.04', color: '#1C1C1C' }}>{d.title}</h2>
          <p style={{ margin: '20px 0 0', fontSize: '15px', lineHeight: '1.6', color: '#4B524A' }}>
            {d.text}{d.email ? ' ' : ''}{d.email && <a href={`mailto:${d.email}`} style={{ color: G, fontWeight: '600' }}>{d.email}</a>}{d.text_end}
          </p>
        </div>
        <div style={{ flex: '999 1 520px', minWidth: '0', borderTop: '1px solid #E1E7D8' }}>
          {list(d.items).map((f, i) => {
            const o = open === i;
            const bar = { position: 'absolute', width: '12px', height: '2px', background: G, borderRadius: '1px' };
            return (
              <div key={i} style={{ borderBottom: '1px solid #E1E7D8' }}>
                <button type="button" aria-expanded={o} onClick={() => setOpen(o ? -1 : i)} style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '20px', padding: '24px 0', background: 'transparent', border: 'none', font: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
                  <span className="disp" style={{ fontSize: '19px', fontWeight: '700', color: '#1C1C1C' }}><span className="sc-interp">{f.q}</span></span>
                  <span aria-hidden="true" style={{ width: '34px', height: '34px', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #D5E2C3', borderRadius: '50%', color: G, background: o ? '#EEF5E3' : 'transparent', position: 'relative', transition: 'background-color .3s ease' }}>
                    <span style={bar} /><span style={{ ...bar, transform: o ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform .35s cubic-bezier(.2,.7,.2,1)' }} />
                  </span>
                </button>
                <div style={{ display: 'grid', gridTemplateRows: o ? '1fr' : '0fr', transition: 'grid-template-rows .4s cubic-bezier(.2,.7,.2,1)' }}>
                  <div style={{ overflow: 'hidden', minHeight: '0' }}>
                    <p style={{ margin: '-6px 0 0', padding: '0 clamp(0px, 6vw, 60px) 26px 0', fontSize: '16px', lineHeight: '1.65', color: '#4B524A', opacity: o ? 1 : 0, transition: 'opacity .35s ease' }}><span className="sc-interp">{f.a}</span></p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* Closing call-to-action band (Lovable AuditCta) */
function Contact({ d }) {
  return (
    <section id="contact" style={{ background: '#EEF5E3', color: '#1C1C1C', position: 'relative', overflow: 'hidden' }}>
      <Anchor id={d.anchor} orig="contact" />
      <svg aria-hidden="true" viewBox="0 0 1440 600" preserveAspectRatio="none" style={{ position: 'absolute', inset: '0', width: '100%', height: '100%', opacity: '.5' }}>
        <path className="flow" d="M-20 480 C 300 380, 520 520, 820 400 S 1300 260, 1460 300" fill="none" stroke="#6E9B3A" strokeWidth="1.2" />
        <path className="flow" d="M-20 540 C 360 440, 600 580, 900 470 S 1320 340, 1460 380" fill="none" stroke="#FFFFFF" strokeWidth="1" opacity=".6" />
      </svg>
      <div className="rv" style={{ position: 'relative', maxWidth: '1000px', margin: '0 auto', padding: PAD, textAlign: 'center' }}>
        <Eyebrow>{d.eyebrow}</Eyebrow>
        <h2 style={{ margin: '0', fontSize: 'clamp(44px, 5.6vw, 84px)', lineHeight: '.98', fontWeight: '800' }}>{d.title}</h2>
        {d.text && <p style={{ margin: '26px auto 0', maxWidth: '660px', fontSize: '18px', lineHeight: '1.6', color: '#2F352F' }}>{d.text}</p>}
        <div style={{ marginTop: '36px', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '14px' }}>
          {d.cta_label && <A className="btn btnp" href={d.cta_url} style={BTN_CTA}>{d.cta_label}</A>}
          {d.phone_label && <A className="btn btng" href={d.phone_url} style={BTN_CTA_GHOST}>{d.phone_label}</A>}
        </div>
        {d.email && <p style={{ margin: '24px 0 0', fontSize: '16px', color: '#2F352F' }}>{d.email}</p>}
        <Extras o={d} known={['anchor', 'eyebrow', 'title', 'text', 'cta_label', 'cta_url', 'phone_label', 'phone_url', 'email']} />
      </div>
    </section>
  );
}







/* Blog / latest articles section */
function Blog({ d }) {
  const items = list(d.items);
  if (!items.length && !d.title) return null;
  return (
    <section id={d.anchor || 'blog'} style={{ background: '#F7F6F1' }}>
      <div style={wrap()}>
        <div className="rv" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '24px 48px', marginBottom: '48px' }}>
          <div style={{ maxWidth: '720px' }}>
            <Eyebrow>{d.eyebrow}</Eyebrow>
            <h2 style={{ ...H2, color: '#1C1C1C' }}>{d.title}</h2>
            {d.text && <p style={LEAD}>{d.text}</p>}
          </div>
          {d.link_label && <A className="navl" href={d.link_url} style={{ color: G, fontWeight: '700', fontSize: '15px' }}>{d.link_label} →</A>}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '24px' }}>
          {items.map((p, i) => (
            <article key={i} className="row rv" style={{ background: '#FFFFFF', border: '1px solid #E1E7D8', borderRadius: '4px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              {p.image_url && (
                <A href={p.url}>
                  <img src={p.image_url} alt="" loading="lazy" style={{ display: 'block', width: '100%', height: '210px', objectFit: 'cover' }} />
                </A>
              )}
              <div style={{ padding: '26px', display: 'flex', flexDirection: 'column', flex: '1' }}>
                <p style={{ margin: '0 0 10px', fontSize: '12px', fontWeight: '700', letterSpacing: '.12em', textTransform: 'uppercase', color: G }}>
                  {[p.category, p.date].filter(Boolean).join(' · ')}
                </p>
                <h3 className="disp rt" style={{ margin: '0', fontSize: '22px', lineHeight: '1.25', fontWeight: '700', letterSpacing: '-0.02em', color: '#1C1C1C', transition: 'color .3s ease' }}>
                  {p.url ? <A href={p.url} style={{ color: 'inherit' }}>{p.title}</A> : p.title}
                </h3>
                {p.text && <p style={{ margin: '12px 0 0', fontSize: '15px', lineHeight: '1.6', color: '#4B524A' }}>{p.text}</p>}
                {p.url && <A className="navl" href={p.url} style={{ marginTop: 'auto', paddingTop: '18px', color: G, fontWeight: '700', fontSize: '15px' }}>{p.link_label || d.read_label || 'Read more'} →</A>}
                <Extras o={p} known={['title', 'text', 'image_url', 'url', 'category', 'date', 'link_label']} />
              </div>
            </article>
          ))}
        </div>
        {!items.length && d.empty_text && (
          <p role="status" style={{ margin: '24px 0 0', color: '#4B524A', fontSize: '15px', lineHeight: '1.6' }}>
            {d.empty_text}
          </p>
        )}
      </div>
    </section>
  );
}






const TRUST_DEFAULTS = {
  eyebrow: 'Trusted by businesses that want to grow',
  title: 'Small team feel. Enterprise-grade delivery.',
  stats: [
    { value: '5.0', label: 'Verified client rating' },
    { value: '1000+', label: 'Projects delivered' },
    { value: '8+', label: 'Years building software' },
    { value: '20+', label: 'Countries with active clients' },
  ],
  logos_label: "Platforms we've designed and built",
  logos: ['Mint Tenant', 'MyListIQ', 'D&W Estate', 'Investmentor', '[Client logo]', '[Partner logo]'].map((name) => ({ name, image_url: '' })),
};

function StatCounter({ value }) {
  const text = str(value);
  const match = text.match(/^(-?[\d,]+(?:\.\d+)?)(.*)$/);
  const isNumeric = Boolean(match);
  const target = match ? Number(match[1].replace(/,/g, '')) : 0;
  const decimals = match && match[1].includes('.') ? match[1].split('.')[1].length : 0;
  const suffix = match ? match[2] : '';
  const ref = useRef(null);
  const prefersReducedMotion = typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [count, setCount] = useState(() => (
    match && prefersReducedMotion ? target : 0
  ));

  useEffect(() => {
    if (!isNumeric || prefersReducedMotion || typeof window === 'undefined') return undefined;
    let frame = 0;
    let startedAt;
    const animate = (now) => {
      if (startedAt === undefined) startedAt = now;
      const progress = Math.min((now - startedAt) / 1400, 1);
      const eased = 1 - (1 - progress) ** 3;
      setCount(target * eased);
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    const start = () => { frame = requestAnimationFrame(animate); };
    const node = ref.current;
    if (!node || !('IntersectionObserver' in window)) {
      start();
      return () => cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      start();
    }, { threshold: 0.35 });
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [text, target, isNumeric, prefersReducedMotion]);

  if (!match) return text;
  const displayed = count >= target
    ? text
    : `${decimals ? count.toFixed(decimals) : Math.floor(count)}${suffix}`;
  return <span ref={ref} aria-label={text}>{displayed}</span>;
}

function TrustStats({ d: apiData }) {
  const d = { ...TRUST_DEFAULTS, ...(apiData || {}) };
  const stats = list(d.stats);
  const logos = list(d.logos);
  return (
    <section id={d.anchor || 'trust'} className="trust" aria-labelledby="trust-title">
      <div className="trust__inner">
        {d.eyebrow && <p className="trust__eyebrow">{d.eyebrow}</p>}
        {d.title && <h2 className="trust__title disp" id="trust-title">{d.title}</h2>}
        {stats.length > 0 && (
          <div className="trust__stats">
            {stats.map((s, i) => (
              <div className="trust__stat" key={i}>
                <p className="trust__value disp"><StatCounter value={s.value} /></p>
                <p className="trust__label">{s.label}</p>
              </div>
            ))}
          </div>
        )}
        {logos.length > 0 && (
          <div className="trust__logos">
            {d.logos_label && <p className="trust__logos-label">{d.logos_label}</p>}
            <ul className="trust__logo-row">
              {logos.map((l, i) => (
                <li key={i} className="trust__logo disp">
                  {l.image_url ? <img src={l.image_url} alt={str(l.name)} loading="lazy" /> : l.name}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}


/* Simple fallback for sections without a dedicated design (new sections created in WP) */
function Generic({ d }) {
  return (
    <section id={d.anchor || undefined} style={{ background: '#FFFFFF' }}>
      <div style={wrap()}>
        <div className="rv" style={{ maxWidth: '820px', marginBottom: '48px' }}>
          <Eyebrow>{d.eyebrow}</Eyebrow>
          {d.title && <h2 style={H2}>{d.title}</h2>}
          {d.text && <p style={LEAD}>{d.text}</p>}
        </div>
        {Array.isArray(d.items) && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '20px' }}>
            {d.items.map((it, i) => (
              <div key={i} className="row rv" style={{ background: '#FFFFFF', border: '1px solid #E1E7D8', borderRadius: '4px', padding: 'clamp(26px, 3vw, 38px)' }}>
                {it.image_url && <img src={it.image_url} alt="" loading="lazy" style={{ display: 'block', width: '100%', maxHeight: '240px', objectFit: 'cover', marginBottom: '20px' }} />}
                {it.kicker && <Eyebrow style={{ margin: '0 0 10px' }}>{it.kicker}</Eyebrow>}
                {it.title && <h3 className="disp rt" style={{ margin: '0', fontSize: 'clamp(22px, 2.2vw, 28px)', fontWeight: '700', letterSpacing: '-0.02em', transition: 'color .3s ease' }}>{it.url ? <A href={it.url}>{it.title}</A> : it.title}</h3>}
                {it.text && <p style={{ margin: '14px 0 0', fontSize: '16px', lineHeight: '1.6', color: '#4B524A' }}>{it.text}</p>}
                <Extras o={it} known={['title', 'text', 'image_url', 'kicker', 'url', 'tags']} />
              </div>
            ))}
          </div>
        )}
        {d.link_label && <A className="navl" href={d.link_url} style={{ display: 'inline-block', marginTop: '24px', color: G, fontWeight: '700' }}>{d.link_label}</A>}
      </div>
    </section>
  );
}

/* Floating "Book a Free AI Audit" button: shown after the hero, hidden near the closing CTA */
function FloatingAudit({ href, label }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const hero = document.getElementById('top'), closing = document.getElementById('contact');
        if (!hero) { setVisible(false); return; }
        const onScreen = (el) => { if (!el) return false; const b = el.getBoundingClientRect(); return b.top < innerHeight && b.bottom > 0; };
        setVisible(hero.getBoundingClientRect().bottom <= 0 && !onScreen(closing));
      });
    };
    update(); window.addEventListener('scroll', update, { passive: true }); window.addEventListener('resize', update);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, []);
  return <A className="btn btnp floating-audit" href={href} hidden={!visible} tabIndex={visible ? 0 : -1} aria-hidden={!visible}>{label}</A>;
}

const BUILD_DEFAULTS = {
  title: 'Let’s Build What You’re Planning Next',
  text: '30 minutes. No pitch deck. We’ll listen to your challenge, share relevant work, and tell you exactly how we’d approach it.',
  cta_label: 'Book a Discovery Call',
  cta_url: '/contact',
  checks: ['Free discovery call', 'No commitment required', 'NDA signed upfront', 'Response within 4 hours'],
};

function BuildCta({ d: apiData }) {
  const d = { ...BUILD_DEFAULTS, ...(apiData || {}) };
  const checks = list(d.checks).map(str).filter(Boolean);
  return (
    <section id={d.anchor || 'build'} className="bcta" aria-labelledby="bcta-title">
      <div className="bcta__inner">
        <div className="bcta__copy">
          <h2 className="bcta__title disp" id="bcta-title">{d.title}</h2>
          {d.text && <p className="bcta__text">{d.text}</p>}
          {checks.length > 0 && (
            <ul className="bcta__checks">
              {checks.map((c, i) => (
                <li key={i}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                  {c}
                </li>
              ))}
            </ul>
          )}
        </div>
        {d.cta_label && (
          <A className="bcta__btn" href={d.cta_url}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18 M8 3v4 M16 3v4" /></svg>
            {d.cta_label}
          </A>
        )}
      </div>
    </section>
  );
}

const REGISTRY = {
  hero: Hero, problems: Problems, ai_in_action: AiAction, system: System,
  work: Work, clients: Clients, process: Process, why: Why, roi: Roi, faq: Faq, contact: Contact,
  blog: Blog,
  what_we_do_2: WhatWeDo2,
  trust_stats: TrustStats,
  testimonials: Testimonials,
  build_cta: BuildCta,
};
const RESERVED = ['seo', 'sections_order'];
const BLOG_SECTION_KEYS = new Set(['blog', 'blogs', 'articles', 'latest_articles', 'insights']);

/* ---------------- page ---------------- */
export default function Home() {
  const { data, error } = useHomeData();
  const { posts: blogPosts, error: blogError } = useLatestBlogPosts();
  useSiteMotion(data); // scroll reveals, heading word-reveal, progress bar, pointer glow/tilt

  useEffect(() => {
    if (!data || !data.seo) return;
    if (data.seo.title) document.title = data.seo.title;
    if (data.seo.description) {
      let m = document.querySelector('meta[name="description"]');
      if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m); }
      m.content = data.seo.description;
    }
  }, [data]);

  if (error) {
    return (
      <main className="ex">
        <div style={wrap()}>
          <p>Could not load content. Please check the API.</p>
          <p><strong>URL:</strong> {API_URL}</p>
          <p><strong>Error:</strong> {error.message}</p>
          {error instanceof TypeError && <p>This usually means a CORS block or an unreachable server. Either enable CORS headers on the WordPress side or use a dev proxy.</p>}
        </div>
      </main>
    );
  }
  if (!data) return <main className="ex" aria-busy="true" style={{ minHeight: '100vh' }} />;

  /* sections_order decides which sections render and in what order. Sections not listed are hidden. */
  const keys = Array.isArray(data.sections_order) ? data.sections_order : Object.keys(data).filter((k) => !RESERVED.includes(k));
  const uniqueKeys = [...new Set(keys)];
  const configuredBlogKey = uniqueKeys.find((key) => BLOG_SECTION_KEYS.has(key.toLowerCase()));
  const orderedKeys = configuredBlogKey
    ? uniqueKeys.filter((key) => !BLOG_SECTION_KEYS.has(key.toLowerCase()) || key === configuredBlogKey)
    : [...uniqueKeys];
  if (!configuredBlogKey) {
    const contactIndex = orderedKeys.indexOf('contact');
    orderedKeys.splice(contactIndex === -1 ? orderedKeys.length : contactIndex, 0, 'blog');
  }
  const buildCtaIndex = orderedKeys.indexOf('build_cta');
  if (buildCtaIndex !== -1) orderedKeys.splice(buildCtaIndex, 1);
  const blogIndex = orderedKeys.indexOf(configuredBlogKey || 'blog');
  if (blogIndex !== -1) orderedKeys.splice(blogIndex + 1, 0, 'build_cta');
  const testimonialProcessIndex = orderedKeys.indexOf('process');
  if (testimonialProcessIndex !== -1) {
    const testimonialsIndex = orderedKeys.indexOf('testimonials');
    if (testimonialsIndex !== -1) orderedKeys.splice(testimonialsIndex, 1);
    orderedKeys.splice(orderedKeys.indexOf('process'), 0, 'testimonials');
  }
  const processIndex = orderedKeys.indexOf('process');
  if (processIndex !== -1) {
    const trustIndex = orderedKeys.indexOf('trust_stats');
    if (trustIndex !== -1) orderedKeys.splice(trustIndex, 1);
    orderedKeys.splice(orderedKeys.indexOf('process') + 1, 0, 'trust_stats');
  }
  const shown = new Set(orderedKeys);
  const hero = data.hero || {};
  const blogData = {
    eyebrow: 'Insights',
    title: 'Ideas worth putting into action',
    text: 'Practical perspectives on AI, automation, and the systems that help businesses grow.',
    ...data.blog,
    items: list(data.blog?.items).length ? data.blog.items : blogPosts,
    empty_text: blogError
      ? 'Articles are temporarily unavailable. Please check back soon.'
      : 'New articles are on the way. Check back soon.',
  };
  const nodes = orderedKeys.map((key) => {
    const d = key === 'blog'
      ? blogData
      : key === 'trust_stats'
        ? (data.trust_stats || {})
        : key === 'testimonials'
          ? (data.testimonials || {})
          : key === 'build_cta'
            ? (data.build_cta || {})
          : data[key];
    if (!d || typeof d !== 'object') return null;
    if (key === 'services') return null;
    if (key === 'built_with') return shown.has('hero') && data.hero ? null : <div key={key}><BuiltWith d={d} /></div>; // rendered inside the hero
    if (key === 'hero') return <Hero key={key} d={d} built={shown.has('built_with') ? data.built_with : null} />;
    if (key === 'problems') return <Problems key={key} d={d} />;
    const C = REGISTRY[key] || Generic;
    return <C key={key} d={d} />;
  });
  return (
    <div className="ex" data-document-role="page" style={{ fontFamily: "'Open Sans', system-ui, sans-serif", color: '#1C1C1C', background: '#FFFFFF', width: '100%', overflowX: 'clip' }}>
      {nodes}
      <FloatingAudit href={hero.primary_url || '/contact'} label={hero.primary_label || 'Book a Free AI Audit'} />
    </div>
  );
}