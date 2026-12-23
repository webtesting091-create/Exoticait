import { useEffect, useRef, useState } from 'react';
import { Link, Routes, Route, useParams, useSearchParams } from 'react-router-dom';
import { animate, motion, MotionConfig, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { WP_BASE_URL } from '../services/api';
import './CaseStudies.css';

const BASE = `${WP_BASE_URL}/exo/v1`;
const EASE = [0.2, 0.7, 0.2, 1];
const VIEW = { once: true, margin: '0px 0px -60px' };

function useApi(path) {
  const [state, setState] = useState({ path });
  useEffect(() => {
    const ctrl = new AbortController();
    fetch(BASE + path, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data) => setState({ path, data }))
      .catch((error) => { if (error?.name !== 'AbortError') setState({ path, error }); });
    return () => ctrl.abort();
  }, [path]);
  return state.path === path ? state : {};
}

// Slides in from the side and sharpens from a blur
function Slide({ children, from = 'left', delay = 0, className }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, x: from === 'left' ? -160 : 160, filter: 'blur(12px)' }} whileInView={{ opacity: 1, x: 0, filter: 'blur(0px)' }} viewport={VIEW} transition={{ duration: 0.9, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

// Headline words flip up one by one
function Words({ as = 'h2', text, className }) {
  const Tag = motion[as];
  const words = String(text ?? '').split(' ');
  return (
    <Tag key={text} className={className} aria-label={text} initial="hide" whileInView="show" viewport={VIEW} transition={{ staggerChildren: 0.09 }}>
      {words.map((w, i) => (
        <span key={i} aria-hidden="true">
          <motion.span className="xcs-motion-word" variants={{ hide: { opacity: 0, y: '0.8em', rotateX: -90 }, show: { opacity: 1, y: 0, rotateX: 0 } }} transition={{ type: 'spring', stiffness: 140, damping: 14 }}>{w}</motion.span>{' '}
        </span>
      ))}
    </Tag>
  );
}

// Each card follows the scroll position, so cards in a row arrive one after another
function Pop({ children, index = 0 }) {
  const ref = useRef(null);
  const col = useRef(index % 3);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 100%', 'start 40%'] });

  useEffect(() => {
    const measure = () => {
      const el = ref.current;
      col.current = Math.round((el.offsetLeft - el.parentElement.offsetLeft) / (el.offsetWidth + 24));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const progress = useTransform(scrollYProgress, (v) => {
    const start = Math.min(col.current, 3) * 0.2;
    return Math.min(Math.max((v - start) / 0.4, 0), 1);
  });
  const smooth = useSpring(progress, { stiffness: 120, damping: 22 });
  const y = useTransform(smooth, [0, 1], [120, 0]);
  const scale = useTransform(smooth, [0, 1], [0.85, 1]);

  return (
    <div ref={ref}>
      <motion.div style={reduce ? { height: '100%' } : { opacity: smooth, y, scale, height: '100%' }}>{children}</motion.div>
    </div>
  );
}

// Hero text moves slower than the page and fades out
function Hero({ children }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 600], [0, 160]);
  const opacity = useTransform(scrollY, [0, 500], [1, 0.1]);
  return (
    <header className="xcs-hero xcs-motion-clip">
      <motion.div className="xcs-wrap" style={reduce ? undefined : { y, opacity }}>{children}</motion.div>
    </header>
  );
}

// Section heading drifts with scroll
function Heading({ text }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [40, -40]);
  return (
    <motion.div ref={ref} style={reduce ? undefined : { y }}>
      <Words className="xcs-detail__h2" text={text} />
    </motion.div>
  );
}

// Counts up to the number inside a stat such as "+120%" or "3x"
function CountUp({ value }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const text = String(value);
  const m = text.match(/^(\D*)(\d[\d,]*(?:\.\d+)?)(\D*)$/);
  const n = useMotionValue(0);
  const shown = useTransform(n, (v) => {
    if (!m) return text;
    const places = m[2].split('.')[1]?.length ?? 0;
    return m[1] + v.toLocaleString('en-US', { minimumFractionDigits: places, maximumFractionDigits: places, useGrouping: m[2].includes(',') }) + m[3];
  });
  useEffect(() => {
    if (!inView || !m) return;
    const run = animate(n, Number(m[2].replace(/,/g, '')), { duration: reduce ? 0 : 1.8, ease: 'easeOut' });
    return () => run.stop();
  }, [inView, text, reduce]);
  return <motion.span ref={ref}>{shown}</motion.span>;
}

function CtaSection({ text }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [-180, 180]);
  return (
    <section ref={ref} className="xcs-cta">
      <motion.svg className="xcs-cta__lines" style={reduce ? undefined : { y }} aria-hidden="true" viewBox="0 0 1440 600" preserveAspectRatio="none">
        <path d="M-20 480C300 380 520 520 820 400S1300 260 1460 300" />
        <path d="M-20 540C360 440 600 580 900 470S1320 340 1460 380" />
      </motion.svg>
      <div className="xcs-cta__inner">
        <Words className="xcs-cta__title" text={text.cta_title} />
        <Slide from="right" delay={0.15}><p className="xcs-cta__text">{text.cta_text}</p></Slide>
        <Slide from="left" delay={0.3}>
          <div className="xcs-cta__actions">
            <a className="xcs-cta__btn xcs-cta__btn--solid" href={text.cta_btn_link}>{text.cta_btn_text}</a>
            <a className="xcs-cta__btn" href={text.cta_phone_link}>{text.cta_phone_text}</a>
          </div>
        </Slide>
      </div>
    </section>
  );
}

function AuditCta({ text }) {
  return text ? <CtaSection text={text} /> : null;
}

function CaseStudies() {
  const { data, error } = useApi('/case-studies');
  const [params, setParams] = useSearchParams();
  const tab = data?.tabs.find((t) => t.slug === params.get('tab'))?.slug;
  const items = data?.items.filter((c) => !tab || c.tabs.includes(tab)) ?? [];
  const pick = (slug) => setParams(slug ? { tab: slug } : {}, { preventScrollReset: true });

  return (
    <main className="xcs-page xcs-motion-clip">
      <Hero key={data ? 'ready' : 'loading'}>
        <Slide from="left"><p className="xcs-eyebrow">{data?.text.list_eyebrow}</p></Slide>
        <Words as="h1" className="xcs-title" text={data?.text.list_title} />
      </Hero>
      <section className="xcs-wrap">
        {error && <p role="alert">Case studies could not load. Refresh the page to try again.</p>}
        {!data && !error && <p>Loading case studies…</p>}
        {data && (
          <Slide from="left">
            <nav className="xcs-tabs" aria-label="Filter case studies">
              {[{ slug: undefined, name: data.text.all_label }, ...data.tabs].map((t) => (
                <button key={t.name} type="button" className="xcs-tab" aria-pressed={tab === t.slug} onClick={() => pick(t.slug)}>{t.name}</button>
              ))}
            </nav>
          </Slide>
        )}
        {data && !items.length && <p>No case studies in this filter yet.</p>}
        <div className="xcs-grid xcs-index__grid" key={tab ?? 'all'}>
          {items.map((c, i) => (
            <Pop key={c.slug} index={i}>
              <article className="xcs-card">
                <h2 className="xcs-index__name">{c.name}</h2>
                <p className="xcs-index__sub">{c.subtitle}</p>
                <ul className="xcs-list xcs-index__points">{c.points.map((p, k) => <li key={k}>{p}</li>)}</ul>
                <Link className="xcs-link xcs-index__more" to={`/case-studies/${c.slug}`} aria-label={`Read more about ${c.name}`}>{data.text.read_more} <span className="xcs-index__arrow" aria-hidden="true">→</span></Link>
              </article>
            </Pop>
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

function Block({ block, from }) {
  if (Array.isArray(block)) return <div className="xcs-grid">{block.map((s, i) => <Pop key={i} index={i}><article className="xcs-card"><h3 className="xcs-detail__label">{s.heading}</h3>{s.body.map((l, k) => <p key={k} className="xcs-detail__value">{l}</p>)}</article></Pop>)}</div>;
  if (block.t === 'pairs') return <div className="xcs-grid">{block.items.map(([label, value], i) => <Pop key={i} index={i}><dl className="xcs-card xcs-detail__pairs"><dt className="xcs-detail__label">{label}</dt><dd className="xcs-detail__value">{value}</dd></dl></Pop>)}</div>;
  if (block.t === 'list') return <Slide from={from}><ul className="xcs-list xcs-detail__list">{block.items.map((x, i) => <li key={i}>{x}</li>)}</ul></Slide>;
  return <Slide from={from}><p className="xcs-detail__text">{block.text}</p></Slide>;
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
    <main className="xcs-page xcs-motion-clip" key={slug}>
      <Hero>
        <Slide from="left"><p className="xcs-eyebrow">{data.text.detail_eyebrow}</p></Slide>
        <Words as="h1" className="xcs-title" text={data.name} />
        <Slide from="left" delay={0.2}><p className="xcs-detail__sub">{data.subtitle}</p></Slide>
        <dl className="xcs-detail__stats">
          {data.stats.map((s, i) => <motion.div key={i} className="xcs-detail__stat" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 + i * 0.18, ease: EASE }}><dd className="xcs-disp"><CountUp value={s.value} /></dd><dt>{s.label}</dt></motion.div>)}
        </dl>
      </Hero>
      {data.sections.map((s, i) => {
        const from = i % 2 ? 'right' : 'left';
        return (
          <section key={i} className={i % 2 ? 'xcs-detail__band' : ''}>
            <div className="xcs-wrap">
              <Heading text={s.heading} />
              <div className="xcs-detail__body">{group(s.blocks).map((b, k) => <Block key={k} block={b} from={from} />)}</div>
            </div>
          </section>
        );
      })}
      <Slide className="xcs-wrap"><Link className="xcs-link" to="/case-studies">← {data.text.back_label}</Link></Slide>
      <AuditCta text={data.text} />
    </main>
  );
}

export default function CaseStudiesModule() {
  return (
    <MotionConfig reducedMotion="user">
      <Routes>
        <Route index element={<CaseStudies />} />
        <Route path=":slug" element={<CaseStudy />} />
      </Routes>
    </MotionConfig>
  );
}