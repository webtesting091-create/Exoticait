import React, { useCallback, useEffect, useRef, useState } from "react";
import { WP_BASE_URL } from "../services/api";
import "./ServicesPage.css";

/* ---- Icons (keys must match includes in the plugin icon list) ---- */

/**
 * Icon keys must match the list in the plugin (includes/icons.php).
 * Unknown keys fall back to "sparkle", so a new icon added in PHP never breaks the page.
 */
const PATHS = {
  sparkle: "M12 3l2 7l7 2l-7 2l-2 7l-2-7l-7-2l7-2z",
  refresh: "M20 8a8 8 0 0 0-15 1M4 16a8 8 0 0 0 15-1M20 3v5h-5M4 21v-5h5",
  link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
  chart: "M4 20V4M4 20h17M8 16v-5M12 16V8M16 16v-7",
  code: "M9 7l-5 5l5 5M15 7l5 5l-5 5",
  monitor: "M3 4h18v13H3zM8 21h8M12 17v4",
  search: "M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14M16 16l5 5",
  layers: "M12 3l9 5l-9 5l-9-5zM3 13l9 5l9-5",
  users: "M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8M2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 0 0 0-6M18 15c3 0 4 3 4 6",
  target: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8M12 12h.1",
  shield: "M12 3l8 3v6c0 5-4 8-8 9c-4-1-8-4-8-9V6zM8.5 12l2.5 2.5l4.5-5",
  file: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7",
  route: "M5 19a2 2 0 1 0 0-.1M19 5a2 2 0 1 0 0-.1M7 19h7a3.5 3.5 0 0 0 0-7h-4a3.5 3.5 0 0 1 0-7h7",
};

function Icon({ name, size = 24 }) {
  const d = PATHS[name] || PATHS.sparkle;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} pathLength="1" />
    </svg>
  );
}

/* ---- Hero diagram ---- */

const CX = 260;
const CY = 206;
const RX = 190;
const RY = 160;
const BOX_W = 120;
const BOX_H = 46;

/**
 * Animated hub-and-spoke diagram. Works for any number of labels (3-10):
 * positions are calculated, so adding/removing a label in WordPress just works.
 */
function HeroDiagram({ centerLines = [], nodes = [], label }) {
  const n = nodes.length;
  if (!n) return null;

  const cycle = Math.max(n * 0.4, 1.2);  
  const points = nodes.map((text, i) => {
    const a = (-90 + (i * 360) / n) * (Math.PI / 180);
    return { text, x: Math.round(CX + RX * Math.cos(a)), y: Math.round(CY + RY * Math.sin(a)) };
  });

  const lines = centerLines.length ? centerLines : [""];
  const lineGap = 22;
  const firstY = CY + 6 - (lines.length - 1) * 10; // 1 line: 212, 2 lines: 202 / 224

  return (
    <svg viewBox="0 0 520 400" width="100%" role="img" aria-label={label || nodes.join(", ")}>
      <circle className="exsp-aspin" cx={CX} cy={CY} r="98" fill="none" stroke="#6E9B3A" strokeWidth="1.5" strokeDasharray="3 9" />

      {points.map((p, i) => {
        const d = `M${CX} ${CY} L${p.x} ${p.y}`;
        return (
          <g key={`l${i}`} fill="none" strokeLinecap="round">
            <path className="exsp-aw" d={d} pathLength="1" stroke="#C9D9B6" strokeWidth="2" style={{ animationDelay: `${0.2 + i * 0.1}s` }} />
            <path
              className={`exsp-ap${i % 2 ? " exsp-ap-back" : ""}`}
              d={d}
              pathLength="100"
              stroke="#4A7324"
              strokeWidth="5"
              style={{ animationDelay: `${i * 0.4}s`, animationDuration: `${cycle}s` }}
            />
          </g>
        );
      })}

      {points.map((p, i) => (
        <g key={`n${i}`} className="exsp-an" style={{ animationDelay: `${0.4 + i * 0.12}s` }}>
          <rect
            className="exsp-alit"
            x={p.x - BOX_W / 2}
            y={p.y - BOX_H / 2}
            width={BOX_W}
            height={BOX_H}
            rx="6"
            fill="#FFFFFF"
            stroke="#C9D9B6"
            strokeWidth="1.5"
            style={{ animationDelay: `${i * 0.4}s`, animationDuration: `${cycle}s` }}
          />
          <text x={p.x} y={p.y + 5.5} textAnchor="middle" fontSize="15.5" fontWeight="700" fill="#1C1C1C">
            {p.text}
          </text>
        </g>
      ))}

      <circle cx={CX} cy={CY} r="72" fill="#EEF5E3" />
      <g className="exsp-an" style={{ animationDelay: "0.2s" }}>
        <circle cx={CX} cy={CY} r="60" fill="#4A7324" />
        {lines.map((t, i) => (
          <text key={i} x={CX} y={firstY + i * lineGap} textAnchor="middle" fontSize="16" fontWeight="800" fill="#FFFFFF">
            {t}
          </text>
        ))}
      </g>
    </svg>
  );
}

/* ---- Data hook ---- */

const cache = new Map(); // endpoint -> data (lives until page reload)

/**
 * Fetches the Services page payload from WordPress.
 *   const { data, loading, error, reload } = useServicesPage("/wp-json/exotica/v1/services-page");
 */
function useServicesPage(endpoint, initialData) {
  const [state, setState] = useState(() => {
    const seed = initialData || cache.get(endpoint) || null;
    return { data: seed, loading: !seed, error: null };
  });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (initialData) return undefined;
    if (nonce === 0 && cache.has(endpoint)) return undefined;

    const controller = new AbortController();
    setState((s) => ({ ...s, loading: !s.data, error: null }));

    fetch(endpoint, { signal: controller.signal, headers: { Accept: "application/json" } })
      .then((res) => {
        if (!res.ok) throw new Error(`Request failed (${res.status})`);
        return res.json();
      })
      .then((json) => {
        if (!json || typeof json !== "object" || !json.hero) throw new Error("Unexpected response from WordPress");
        cache.set(endpoint, json);
        setState({ data: json, loading: false, error: null });
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setState((s) => ({ ...s, loading: false, error: err.message || "Could not load content" }));
      });

    return () => controller.abort();
  }, [endpoint, initialData, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, reload };
}

/* ---- Page ---- */
const DEFAULT_ENDPOINT = `${WP_BASE_URL}/exotica/v1/services-page`;

/* ---------- small helpers ---------- */

const isExternal = (href = "") => /^(https?:|mailto:|tel:|#)/i.test(href);
const telHref = (phone = "") => `tel:${phone.replace(/[^\d+]/g, "")}`;

/**
 * Renders <a> by default. To use client-side routing pass your router link:
 *   <ServicesPage linkComponent={Link} />            (react-router: prop "to")
 *   <ServicesPage linkComponent={NextLink} linkProp="href" />
 */
function SmartLink({ href, linkComponent: LinkC, linkProp = "to", children, ...rest }) {
  if (LinkC && href && !isExternal(href)) {
    return (
      <LinkC {...{ [linkProp]: href }} {...rest}>
        {children}
      </LinkC>
    );
  }
  return (
    <a href={href || "#"} {...rest}>
      {children}
    </a>
  );
}

function Section({ tone = "white", id, className = "", children }) {
  return (
    <section id={id} className={`exsp-section exsp-tone-${tone} ${className}`}>
      <div className="exsp-container">{children}</div>
    </section>
  );
}

function SectionHeading({ children }) {
  return <h2 className="exsp-rv exsp-h2">{children}</h2>;
}

/* ---------- the page ---------- */

export default function ServicesPage({
  endpoint = DEFAULT_ENDPOINT,
  initialData,
  linkComponent,
  linkProp = "to",
  setDocumentMeta = true,
  className = "",
}) {
  const { data, loading, error, reload } = useServicesPage(endpoint, initialData);
  const rootRef = useRef(null);
  const linkProps = { linkComponent, linkProp };

  // <title> + meta description from WordPress (skip if you use react-helmet etc.)
  useEffect(() => {
    if (!setDocumentMeta || !data?.seo) return;
    if (data.seo.title) document.title = data.seo.title;
    if (data.seo.description) {
      let tag = document.querySelector('meta[name="description"]');
      if (!tag) {
        tag = document.createElement("meta");
        tag.name = "description";
        document.head.appendChild(tag);
      }
      tag.content = data.seo.description;
    }
  }, [data, setDocumentMeta]);

  // Scroll reveal (adds .is-in when an element enters the viewport)
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !data) return undefined;
    const targets = root.querySelectorAll(".exsp-rv, .exsp-anim");
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) {
      targets.forEach((t) => t.classList.add("is-in"));
      return undefined;
    }
    root.setAttribute("data-motion", "on");
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, [data]);

  if (loading) {
    return (
      <div className={`exsp ${className}`} aria-busy="true">
        <div className="exsp-state">
          <div className="exsp-skel exsp-skel--title" />
          <div className="exsp-skel" />
          <div className="exsp-skel exsp-skel--short" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className={`exsp ${className}`}>
        <div className="exsp-state" role="alert">
          <p className="exsp-state__msg">We couldn’t load this page right now.</p>
          <button type="button" className="exsp-btn exsp-btn--primary" onClick={reload}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  const { hero, services, steps, why, work, cta } = data;
  const show = (s, list) => s && s.enabled && (!list || (s.items && s.items.length > 0));

  return (
    <div className={`exsp ${className}`} ref={rootRef}>
      {/* HERO */}
      <section className="exsp-hero">
        <div className="exsp-container exsp-hero__inner">
          <div className="exsp-hero__grid">
            <div>
              {hero.eyebrow && <p className="exsp-rise exsp-eyebrow">{hero.eyebrow}</p>}
              <h1 className="exsp-rise exsp-title">{hero.title}</h1>
              {hero.lead && <p className="exsp-rise exsp-d2 exsp-lead">{hero.lead}</p>}
            </div>
            {hero.nodes?.length > 0 && (
              <div className="exsp-rise exsp-d3 exsp-stage">
                <div className="exsp-panel">
                  <HeroDiagram centerLines={hero.centerLines} nodes={hero.nodes} label={hero.title} />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* WHAT WE DO — services from the "Services" post type */}
      {show(services, true) && (
        <Section tone="white" id="services">
          <SectionHeading>{services.heading}</SectionHeading>
          <div className="exsp-anim exsp-rows exsp-rows--wide">
            {services.items.map((s, i) => (
              <SmartLink key={s.id} href={s.link} className="exsp-row exsp-row--link" style={{ "--i": i }} {...linkProps}>
                <span className="exsp-ico">
                  <Icon name={s.icon} />
                </span>
                <h3>{s.title}</h3>
                <p>{s.description}</p>
              </SmartLink>
            ))}
          </div>
        </Section>
      )}

      {/* HOW WE ENGAGE */}
      {show(steps, true) && (
        <Section tone="cream">
          <SectionHeading>{steps.heading}</SectionHeading>
          <ol className="exsp-anim exsp-rows exsp-steps">
            {steps.items.map((s, i) => (
              <li key={i} style={{ "--i": i }}>
                <span className="exsp-step-num">{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {/* WHY US */}
      {show(why, true) && (
        <Section tone="white">
          <SectionHeading>{why.heading}</SectionHeading>
          <div className="exsp-anim exsp-rows exsp-rows--cols2">
            {why.items.map((s, i) => (
              <div key={i} className="exsp-row" style={{ "--i": i }}>
                <span className="exsp-ico">
                  <Icon name={s.icon} />
                </span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* SELECTED WORK */}
      {show(work, true) && (
        <Section tone="green">
          <SectionHeading>{work.heading}</SectionHeading>
          <div className="exsp-anim exsp-rows exsp-rows--wide">
            {work.items.map((s, i) => (
              <div key={i} className="exsp-row" style={{ "--i": i }}>
                <span className="exsp-ico">
                  <Icon name={s.icon} />
                </span>
                <h3>{s.title}</h3>
                <p>
                  {s.text}
                  {s.focus && <em className="exsp-focus">Focus: {s.focus}.</em>}
                </p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* CALL TO ACTION */}
      {show(cta) && (
        <section id="contact" className="exsp-cta">
          <svg className="exsp-cta__bg" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 1440 600">
            <path className="exsp-flow" d="M-20 480 C 300 380, 520 520, 820 400 S 1300 260, 1460 300" fill="none" stroke="#6E9B3A" strokeWidth="1.2" />
            <path className="exsp-flow" d="M-20 540 C 360 440, 600 580, 900 470 S 1320 340, 1460 380" fill="none" opacity=".6" stroke="#FFFFFF" strokeWidth="1" />
          </svg>
          <div className="exsp-rv exsp-cta__inner">
            <h2 className="exsp-cta__title">{cta.heading}</h2>
            {cta.text && <p className="exsp-cta__text">{cta.text}</p>}
            {(cta.buttonLabel || cta.phone) && (
              <div className="exsp-cta__actions">
                {cta.buttonLabel && (
                  <SmartLink href={cta.buttonUrl} className="exsp-btn exsp-btn--primary" {...linkProps}>
                    {cta.buttonLabel}
                  </SmartLink>
                )}
                {cta.phone && (
                  <a className="exsp-btn exsp-btn--ghost" href={telHref(cta.phone)}>
                    {cta.phone}
                  </a>
                )}
              </div>
            )}
            {cta.email && (
              <p className="exsp-cta__email">
                <a href={`mailto:${cta.email}`}>{cta.email}</a>
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}