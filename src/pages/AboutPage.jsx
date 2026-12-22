import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { auditHref } from "../components/exotica/industries";
import { WP_BASE_URL } from "../services/api";
import { useSiteMotion } from "./useSiteMotion";
import "./AboutPage.css";

const API = `${WP_BASE_URL}/exotica/v1/about`;

function Motion() {
  useSiteMotion();
  return null;
}

function IndustryCta() {
  return <section id="contact" className="ind-cta">
    <svg aria-hidden="true" viewBox="0 0 1440 600" preserveAspectRatio="none" className="ind-cta-lines">
      <path className="flow" d="M-20 480 C 300 380, 520 520, 820 400 S 1300 260, 1460 300" fill="none" stroke="#6E9B3A" strokeWidth="1.2" />
      <path className="flow" d="M-20 540 C 360 440, 600 580, 900 470 S 1320 340, 1460 380" fill="none" stroke="#FFFFFF" strokeWidth="1" opacity=".6" />
    </svg>
    <div className="ind-wrap ind-cta-inner rv">
      <h2 className="ind-cta-title">Find out what AI and automation can do for you.</h2>
      <p className="ind-cta-text">A short call. We show you what to automate first.</p>
      <div className="ind-cta-actions">
        <Link className="btn btnp ind-btn" to={auditHref}>Book a Free AI Audit</Link>
        <a className="btn btng ind-ghost" href="tel:+14316003626">+1 (431) 600-3626</a>
      </div>
      <p className="ind-cta-mail">info@exoticaitsolutions.com</p>
    </div>
  </section>;
}

function Section({ title, tone = "", children }) {
  return <section className={tone}>
    <div className="ind-wrap">
      {title && <h2 className="rv page-h2">{title}</h2>}
      {children}
    </div>
  </section>;
}

function Cards({ items = [] }) {
  return <div className="page-grid about-grid">{items.map((item, i) => <article key={i} className="row rv page-card">
    <h3 className="rt about-card-title">{item.title}</h3>
    <p className="about-card-text">{item.text}</p>
  </article>)}</div>;
}

export default function AboutPage() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    let active = true;
    fetch(API, { signal: controller.signal })
      .then((res) => { if (!res.ok) throw new Error(res.status); return res.json(); })
      .then((json) => active && setData(json))
      .catch(() => active && setFailed(true));
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, []);

  useEffect(() => { document.title = "About Exotica IT Solutions"; }, []);

  if (!data) return <div className="ex ind-page"><div className="ind-loading" aria-busy={!failed}>{failed && <p className="ind-wrap">This page could not be loaded. Please refresh.</p>}</div></div>;

  return <div key="ready" className="ex ind-page">
    <Motion />
    <main>
      <section className="industry-hero ind-hero">
        <div className="ind-wrap ind-hero-inner">
          <p className="rise page-eyebrow">{data.eyebrow}</p>
          <h1 className="rise about-title">{data.title}</h1>
          <p className="rise d2 page-lead about-intro">{data.intro}</p>
        </div>
      </section>
      <Section>
        <div className="page-grid">{(data.purpose || []).map((item, i) => <article key={i} className="row rv page-card">
          <h2 className="rt about-card-title">{item.title}</h2>
          <p className="about-card-text about-large">{item.text}</p>
        </article>)}</div>
      </Section>
      <Section title={data.values_title} tone="about-warm"><Cards items={data.values} /></Section>
      <Section title={data.delivery_title}>
        <ol className="page-grid about-grid about-list">{(data.delivery || []).map((item, i) => <li key={i} className="row rv page-card">
          <span className="disp page-step">{i + 1}</span>
          <h3 className="rt about-card-title about-step-title">{item.title}</h3>
          <p className="about-card-text">{item.text}</p>
        </li>)}</ol>
      </Section>
      <Section title={data.models_title} tone="ind-soft"><Cards items={data.models} /></Section>
      <Section title={data.leaders_title}>
        <div className="page-grid about-grid">{(data.leaders || []).map((item, i) => <article key={i} className="row rv page-card about-person">
          <span className="disp page-avatar" aria-hidden="true">{(item.title || "").split(" ").map((part) => part[0]).join("")}</span>
          <div><h3 className="rt about-card-title">{item.title}</h3><p className="about-role">{item.text}</p></div>
        </article>)}</div>
      </Section>
      <Section title={data.locations_title} tone="about-warm">
        <Cards items={data.locations} />
        {data.note && <p className="rv about-note">{data.note}</p>}
      </Section>
      {(data.custom || []).map((block, i) => <Section key={i} title={block.title}>
        {block.text && <p className="rv about-custom-text">{block.text}</p>}
        {block.image && <img className="rv about-image" src={block.image} alt={block.title} />}
      </Section>)}
      <Section title={data.stories_title}>
        {!data.testimonials?.length ? <p className="page-lead about-empty">Client stories will be added here soon.</p> : <div className="page-grid about-grid">{data.testimonials.map((item, i) => <figure key={i} className="row rv page-card about-quote">
          <blockquote>{item.quote}</blockquote>
          <figcaption><strong>{item.name}</strong>{[item.role, item.company].filter(Boolean).join(", ")}</figcaption>
        </figure>)}</div>}
      </Section>
      <IndustryCta />
    </main>
  </div>;
}
