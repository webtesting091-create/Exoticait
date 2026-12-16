import React, { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { WP_BASE_URL } from "../services/api";
import "./ServiceDetailPage.css";

/* ---- Icons ---- */

/**
 * Icon keys must match includes/icons.php in the plugin.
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
  chat: "M4 5h16v11H10l-6 4z",
  phone: "M6 3h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z",
  book: "M4 5c3-1 6-1 8 1c2-2 5-2 8-1v14c-3-1-6-1-8 1c-2-2-5-2-8-1zM12 6v14",
  bell: "M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4",
  trend: "M3 17l6-6l4 4l8-8M15 7h6v6",
  cart: "M3 4h3l2 11h11l2-8H7M10 20h.1M17 20h.1",
  pen: "M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3",
  pin: "M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11M12 8a2 2 0 1 0 0 4a2 2 0 0 0 0-4",
  send: "M3 11l18-8l-7 18l-3-7zM11 14l10-11",
  data: "M4 6c0-4 16-4 16 0s-16 4-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0",
};

function Icon({ name }) {
  const d = PATHS[name] || PATHS.sparkle;
  return (
    <span className="exsd-ico" aria-hidden="true">
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
      >
        <path d={d} pathLength="1" />
      </svg>
    </span>
  );
}

/* ---- Hero diagram ---- */

const CX = 260;
const CY = 200;
const BOX_H = 46;
const PULSE_STEP = 0.7;

const boxWidth = (text) => Math.min(176, Math.max(96, Math.round(text.length * 8.8 + 34)));
const clampX = (x, w) => Math.max(8 + w / 2, Math.min(512 - w / 2, x));

/**
 * Positions for the labels around the centre.
 * Exactly four labels use a cross (left, right, bottom, top); any other
 * count (2-10) is spread evenly on an ellipse starting at the top.
 */
function layout(labels) {
  const n = labels.length;
  const boxes = labels.map((text) => ({ text, w: boxWidth(text) }));
  if (n === 4) {
    const spots = [
      (w) => [8 + w / 2, CY],
      (w) => [512 - w / 2, CY],
      () => [CX, 344],
      () => [CX, 58],
    ];
    return boxes.map((b, i) => {
      const [x, y] = spots[i](b.w);
      return { ...b, x: Math.round(x), y };
    });
  }
  return boxes.map((b, i) => {
    const a = (-90 + (i * 360) / n) * (Math.PI / 180);
    return { ...b, x: Math.round(clampX(CX + 190 * Math.cos(a), b.w)), y: Math.round(CY + 146 * Math.sin(a)) };
  });
}

function centerLines(label = "") {
  const text = label.trim();
  if (text.length > 8 && text.includes(" ")) {
    const parts = text.split(/\s+/);
    const mid = Math.ceil(parts.length / 2);
    return [parts.slice(0, mid).join(" "), parts.slice(mid).join(" ")];
  }
  return [text];
}

/**
 * Animated hub diagram. The number of labels is free (2-10), so adding or
 * removing a label in WordPress just works.
 * flow: "in_then_out" | "all_out" | "alternate" (pulse direction per spoke).
 */
function HubDiagram({ centerLabel, nodes = [], flow = "all_out", label }) {
  const list = nodes.slice(0, 10);
  const n = list.length;
  if (!n) return null;

  const points = layout(list);
  const cycle = Math.max(n * PULSE_STEP + 0.9, 2.8);
  const isInbound = (i) => (flow === "alternate" ? i % 2 === 1 : flow === "in_then_out" ? i === 0 : false);
  const lines = centerLines(centerLabel);
  const lineGap = 22;
  const firstY = CY + 6 - (lines.length - 1) * 11;

  return (
    <svg viewBox="0 0 520 400" width="100%" role="img" aria-label={label || list.join(", ")}>
      <circle className="exsd-aspin" cx={CX} cy={CY} r="86" fill="none" stroke="#6E9B3A" strokeWidth="1.5" strokeDasharray="3 9" />

      {points.map((p, i) => {
        const d = `M${CX} ${CY} L${p.x} ${p.y}`;
        const inbound = isInbound(i);
        return (
          <g key={`w${i}`} fill="none" strokeLinecap="round">
            <path className="exsd-aw" d={d} pathLength="1" stroke="#C9D9B6" strokeWidth="2" style={{ animationDelay: `${0.3 + i * 0.15}s` }} />
            <path
              className={`exsd-ap${inbound ? " exsd-ap-back" : ""}`}
              d={d}
              pathLength="100"
              stroke="#4A7324"
              strokeWidth="5"
              style={{ animationDelay: `${i * PULSE_STEP}s`, animationDuration: `${cycle}s` }}
            />
          </g>
        );
      })}

      <circle className="exsd-aring" cx={CX} cy={CY} r="62" fill="#EEF5E3" />
      <g className="exsd-an" style={{ animationDelay: "0.2s" }}>
        <circle cx={CX} cy={CY} r="50" fill="#4A7324" />
        {lines.map((t, i) => (
          <text key={i} x={CX} y={firstY + i * lineGap} textAnchor="middle" fontSize="17" fontWeight="800" fill="#FFFFFF">
            {t}
          </text>
        ))}
      </g>

      {points.map((p, i) => (
        <g key={`n${i}`} className="exsd-an" style={{ animationDelay: `${0.3 + i * 0.15}s` }}>
          <rect
            className={`exsd-alit${isInbound(i) ? " exsd-alit-src" : ""}`}
            x={p.x - p.w / 2}
            y={p.y - BOX_H / 2}
            width={p.w}
            height={BOX_H}
            rx="6"
            fill="#FFFFFF"
            stroke="#C9D9B6"
            strokeWidth="1.5"
            style={{ animationDelay: `${i * PULSE_STEP}s`, animationDuration: `${cycle}s` }}
          />
          <text x={p.x} y={p.y + 5.5} textAnchor="middle" fontSize="15.5" fontWeight="700" fill="#1C1C1C">
            {p.text}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The drawing leans gently toward the pointer. */
function Stage({ children }) {
  const move = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--ry", `${((e.clientX - box.left) / box.width - 0.5) * 9}deg`);
    e.currentTarget.style.setProperty("--rx", `${(0.5 - (e.clientY - box.top) / box.height) * 9}deg`);
  };
  const leave = (e) => {
    e.currentTarget.style.removeProperty("--rx");
    e.currentTarget.style.removeProperty("--ry");
  };
  return (
    <div className="exsd-rise exsd-d3 exsd-stage" onPointerMove={move} onPointerLeave={leave}>
      <div className="exsd-float">
        <div className="exsd-panel">{children}</div>
      </div>
    </div>
  );
}

/* ---- Data hook ---- */

const cache = new Map(); // endpoint -> data (lives until page reload)

/**
 * Fetches one service payload from WordPress.
 *   const { data, loading, error, notFound, reload } = useServiceDetail(endpoint);
 */
function useServiceDetail(endpoint, initialData) {
  const [state, setState] = useState(() => {
    const seed = initialData || cache.get(endpoint) || null;
    return { data: seed, loading: !seed, error: null, notFound: false };
  });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (initialData) return undefined;

    if (nonce === 0 && cache.has(endpoint)) {
      setState({ data: cache.get(endpoint), loading: false, error: null, notFound: false });
      return undefined;
    }

    const controller = new AbortController();
    setState({ data: null, loading: true, error: null, notFound: false });

    fetch(endpoint, { signal: controller.signal, headers: { Accept: "application/json" } })
      .then((res) => {
        if (res.status === 404) {
          const err = new Error("Service not found");
          err.notFound = true;
          throw err;
        }
        if (!res.ok) throw new Error(`Request failed (${res.status})`);
        return res.json();
      })
      .then((json) => {
        if (!json || typeof json !== "object" || !json.hero) throw new Error("Unexpected response from WordPress");
        cache.set(endpoint, json);
        setState({ data: json, loading: false, error: null, notFound: false });
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setState({ data: null, loading: false, error: err.message || "Could not load content", notFound: !!err.notFound });
      });

    return () => controller.abort();
  }, [endpoint, initialData, nonce]);

  const reload = useCallback(() => setNonce((v) => v + 1), []);
  return { ...state, reload };
}

/* ---- Helpers ---- */

const DEFAULT_BASE = `${WP_BASE_URL}/exotica/v1/service`;

const isExternal = (href = "") => /^(https?:|mailto:|tel:|#)/i.test(href);
const telHref = (phone = "") => `tel:${phone.replace(/[^\d+]/g, "")}`;
const order = (i) => ({ "--i": i });

/** Last non-empty segment of the current URL, used when no slug prop is given. */
function slugFromLocation() {
  if (typeof window === "undefined") return "";
  const parts = window.location.pathname.split("/").filter(Boolean);
  return parts[parts.length - 1] || "";
}

/**
 * Renders <a> by default. To use client-side routing pass your router link:
 *   <ServiceDetailPage linkComponent={Link} />                    (react-router: prop "to")
 *   <ServiceDetailPage linkComponent={NextLink} linkProp="href" />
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

function Section({ tone = "white", className = "", children }) {
  return (
    <section className={`exsd-section exsd-tone-${tone} ${className}`}>
      <div className="exsd-container">{children}</div>
    </section>
  );
}

/** A list of icon + title + text rows. "wide" puts title and text side by side on large screens. */
function Rows({ items, wide }) {
  return (
    <div className={`exsd-anim exsd-rows ${wide ? "exsd-rows--wide" : "exsd-rows--cols2"}`}>
      {items.map((row, i) => (
        <div key={i} className="exsd-row" style={order(i)}>
          <Icon name={row.icon} />
          <h3>{row.title}</h3>
          <p>{row.text}</p>
        </div>
      ))}
    </div>
  );
}

/* ---- Page ---- */

export default function ServiceDetailPage({
  slug: slugProp,
  endpoint: endpointProp,
  initialData,
  linkComponent,
  linkProp = "to",
  allServicesUrl = "/services",
  setDocumentMeta = true,
  className = "",
}) {
  const slug = slugProp || slugFromLocation();
  const endpoint = endpointProp || `${DEFAULT_BASE}/${encodeURIComponent(slug)}`;
  const { data, loading, error, notFound, reload } = useServiceDetail(endpoint, initialData);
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
    const targets = root.querySelectorAll(".exsd-rv, .exsd-anim");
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
      <div className={`exsd ${className}`} aria-busy="true">
        <div className="exsd-state">
          <div className="exsd-skel exsd-skel--title" />
          <div className="exsd-skel" />
          <div className="exsd-skel exsd-skel--short" />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className={`exsd ${className}`}>
        <div className="exsd-state" role="alert">
          <h1 className="exsd-state__title">Service not found</h1>
          <p className="exsd-state__msg">We could not find that service.</p>
          <SmartLink href={allServicesUrl} className="exsd-btn exsd-btn--primary" {...linkProps}>
            See all services
          </SmartLink>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className={`exsd ${className}`}>
        <div className="exsd-state" role="alert">
          <p className="exsd-state__msg">We couldn’t load this page right now.</p>
          <button type="button" className="exsd-btn exsd-btn--primary" onClick={reload}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  const { hero, pays, caps, extra, faq, related, tools = [], caseLink, cta } = data;
  const has = (s) => s && s.items && s.items.length > 0;

  return (
    <div className={`exsd ${className}`} ref={rootRef}>
      {/* The key rebuilds the content when you move between services, so every animation replays. */}
      <Fragment key={data.slug}>
        {/* HERO */}
        <section className="exsd-hero">
          <div className="exsd-container">
            <div className="exsd-hero__grid">
              <div>
                {hero.eyebrow && <p className="exsd-rise exsd-eyebrow">{hero.eyebrow}</p>}
                <h1 className="exsd-rise exsd-title">{hero.title}</h1>
                {hero.lead && <p className="exsd-rise exsd-d2 exsd-lead">{hero.lead}</p>}
              </div>
              {hero.nodes?.length > 0 && (
                <Stage>
                  <HubDiagram centerLabel={hero.centerLabel} nodes={hero.nodes} flow={hero.flow} label={hero.title} />
                </Stage>
              )}
            </div>
          </div>
        </section>

        {/* WHERE IT PAYS */}
        {has(pays) && (
          <Section tone="white">
            <h2 className="exsd-rv exsd-h2">{pays.title}</h2>
            <Rows items={pays.items} />
          </Section>
        )}

        {/* WHAT WE BUILD */}
        {has(caps) && (
          <Section tone="stone">
            <h2 className="exsd-rv exsd-h2">{caps.title}</h2>
            <Rows items={caps.items} wide />
          </Section>
        )}

        {/* OPTIONAL THIRD SECTION */}
        {extra?.title && (
          <Section tone="green">
            <h2 className="exsd-rv exsd-h2">{extra.title}</h2>
            {extra.text && <p className="exsd-rv exsd-quote">{extra.text}</p>}
            {has(extra) && <Rows items={extra.items} />}
          </Section>
        )}

        {/* FAQ */}
        {has(faq) && (
          <Section tone="white">
            <h2 className="exsd-rv exsd-h2">{faq.title}</h2>
            <div className="exsd-rv exsd-faq">
              {faq.items.map((f, i) => (
                <details key={i}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
            {related && (
              <p className="exsd-rv exsd-related">
                <strong>Related work:</strong> {related}
              </p>
            )}
            {caseLink?.label && (
              <p className="exsd-rv exsd-more">
                <SmartLink href={caseLink.url} className="exsd-link" {...linkProps}>
                  {caseLink.label}
                </SmartLink>
              </p>
            )}
          </Section>
        )}

        {/* TECHNOLOGIES STRIP */}
        {tools.length > 0 && (
          <div className="exsd-tools" aria-label={`Technologies: ${tools.join(", ")}`}>
            <div className="exsd-track" aria-hidden="true">
              {[0, 1].map((half) => (
                <div key={half}>
                  {[...tools, ...tools].map((tool, i) => (
                    <span key={i} className={i < tools.length ? undefined : "exsd-dup"}>
                      {tool}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CALL TO ACTION */}
        {cta && cta.enabled && (
          <section id="contact" className="exsd-cta">
            <svg className="exsd-cta__bg" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 1440 600">
              <path className="exsd-flow" d="M-20 480 C 300 380, 520 520, 820 400 S 1300 260, 1460 300" fill="none" stroke="#6E9B3A" strokeWidth="1.2" />
              <path className="exsd-flow" d="M-20 540 C 360 440, 600 580, 900 470 S 1320 340, 1460 380" fill="none" opacity=".6" stroke="#FFFFFF" strokeWidth="1" />
            </svg>
            <div className="exsd-rv exsd-cta__inner">
              <h2 className="exsd-cta__title">{cta.heading}</h2>
              {cta.text && <p className="exsd-cta__text">{cta.text}</p>}
              {(cta.buttonLabel || cta.phone) && (
                <div className="exsd-cta__actions">
                  {cta.buttonLabel && (
                    <SmartLink href={cta.buttonUrl} className="exsd-btn exsd-btn--primary" {...linkProps}>
                      {cta.buttonLabel}
                    </SmartLink>
                  )}
                  {cta.phone && (
                    <a className="exsd-btn exsd-btn--ghost" href={telHref(cta.phone)}>
                      {cta.phone}
                    </a>
                  )}
                </div>
              )}
              {cta.email && (
                <p className="exsd-cta__email">
                  <a href={`mailto:${cta.email}`}>{cta.email}</a>
                </p>
              )}
            </div>
          </section>
        )}
      </Fragment>
    </div>
  );
}
