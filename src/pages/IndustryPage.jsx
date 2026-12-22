import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RoiCalculator, presetHours } from "../components/ExoticaRoiCalculator";
import { auditHref, builds, industries, workflows, workedExamples } from "../components/exotica/industries";
import { useSiteMotion } from "./useSiteMotion";
import "./IndustryPage.css";

const API = "https://ai.exoticaitsolutions.com/wp-json/exotica/v1/industries/";

function Motion() {
  useSiteMotion();
  return null;
}

function fallback(index) {
  const i = industries[index], w = workflows[index], e = workedExamples[index];
  if (!i || !w) return null;
  return { title: i.name, roi_type: i.name, headline: i.headline, summary: builds[index], bottleneck: i.bottleneck, before: w.before, outcome: w.outcome, proof: i.proof, worked_in: e[0], worked_ai: e[1], worked_person: e[2], steps: w.steps.map(([label, text, tag]) => ({ label, text, tag })), custom: [] };
}

function useIndustry(slug, index) {
  const [state, setState] = useState(() => typeof window === "undefined" ? { data: fallback(index), ready: true } : { data: null, ready: false });
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    let active = true;
    setState({ data: null, ready: false });
    fetch(API + encodeURIComponent(slug), { signal: controller.signal })
      .then((res) => { if (!res.ok) throw new Error(res.status); return res.json(); })
      .then((data) => active && setState({ data, ready: true }))
      .catch(() => active && setState({ data: fallback(index), ready: true }));
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [slug, index]);
  return state;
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

export default function IndustryPage({ slug: key }) {
  const index = industries.findIndex((item) => item.path === `/${key}`);
  const { data, ready } = useIndustry(key, index);
  const roi = data?.roi_type in presetHours ? data.roi_type : "Other";
  useEffect(() => { if (data) document.title = `${data.title} | Exotica`; }, [data]);
  return <div key={ready ? key : "loading"} className="ex ind-page">
    <Motion />
    <main>
      {!data ? <div className="ind-loading" aria-busy={!ready}>{ready && <p className="ind-wrap">This industry page is not available.</p>}</div> : <>
      <section className="industry-hero ind-hero">
        <div className="ind-wrap ind-hero-inner">
          <p className="rise ind-eyebrow">{data.title}</p>
          <h1 className="ind-title">{(data.headline || "").split(" ").map((word, i) => <span key={i}><span className="wd">{word}</span>{" "}</span>)}</h1>
          <p className="rise d2 ind-summary">{data.summary}</p>
          <Link className="btn btnp rise d3 ind-btn ind-hero-btn" to={auditHref}>Book a Free AI Audit</Link>
        </div>
      </section>
      <section className="ind-white">
        <div className="ind-wrap">
          <div className="rv ind-intro">
            <h2 className="ind-h2">Top bottleneck</h2>
            <p className="ind-bottleneck">{data.bottleneck}</p>
          </div>
          <div className="rv ind-flowbox">
            <p className="ind-before"><strong>Before:</strong> {data.before}</p>
            <p className="ind-label">Example workflow</p>
            <div className="ind-steps">{(data.steps || []).map(({ label, text, tag }, i) => <div key={i}>
              <div className="ind-step-top"><span className="disp ind-num" data-tag={tag}>{i + 1}</span><svg height="2" className="ind-line" aria-hidden="true"><line className="flow" x1="0" y1="1" x2="400" y2="1" stroke="#9DBE6E" strokeWidth="2" /></svg></div>
              <p className="ind-step-label">{label}<span className="ind-tag">{tag}</span></p><p className="ind-step-text">{text}</p>
            </div>)}</div>
            <p className="disp ind-outcome">{data.outcome}</p>
            {(data.worked_in || data.worked_ai || data.worked_person) && <div className="worked-example rv ind-worked">
              <h3 className="ind-worked-title">Worked example</h3>
              <div className="worked-example-grid">{[["Comes in", data.worked_in], ["AI reads", data.worked_ai], ["Person decides", data.worked_person]].map(([label, text]) => <article key={label} className="row rv example-box">
                <h4 className="ind-box-label">{label}</h4>
                <p className="ind-box-text">{text}</p>
              </article>)}</div>
              <p className="ind-note">Illustrative example</p>
            </div>}
            {data.proof && <p className="ind-proof"><a className="navl" href="/#work">{data.proof}</a></p>}
            {data.custom?.length > 0 && <div className="ind-custom">{data.custom.map((f) => <div key={f.key} className="rv">
              <h3>{f.label}</h3>
              {f.type === "image" ? <img src={f.value} alt={f.label} /> : f.type === "url" ? <p><a className="navl" href={f.value}>{f.value}</a></p> : <p>{f.value}</p>}
            </div>)}</div>}
          </div>
        </div>
      </section>
      <section id="roi" className="ind-soft"><div className="ind-wrap"><h2 className="rv ind-roi-title">What is manual work costing you?</h2><p className="ind-roi-text">A quick, conservative estimate. In your free AI Audit, we check this estimate with you.</p><RoiCalculator key={roi} industry={roi} /></div></section>
      <IndustryCta />
      </>}
    </main>
  </div>;
}