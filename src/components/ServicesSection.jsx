import { useState } from 'react';
import './ServicesSection.css';

/* Default content. data.what_we_do_2 from the WordPress API overrides it. */
const DEFAULTS = {
  eyebrow: 'What we do',
  title: 'Six capabilities. One team accountable for the outcome.',
  intro: 'Strategy, design, engineering and automation under one roof, so nothing gets lost between vendors.',
  labels: { build: 'What we build', problem: 'The problem it solves', value: 'The value' },
  items: [
    {
      title: 'Intelligent Automation',
      kicker: 'Workflows',
      build: 'End-to-end workflows that move data between your CRM, inbox, payments and documents, without anyone copying and pasting.',
      problem: 'Teams losing hours to re-keying data, chasing follow-ups and stitching tools together by hand.',
      value: 'Faster turnaround, fewer errors, and people freed up for revenue work.',
      tags: ['n8n', 'Make.com', 'Zapier', 'Airtable', 'Webhooks & APIs'],
      icon_path: 'M3 5h7v5H3zM14 14h7v5h-7zM6.5 10v4a2 2 0 0 0 2 2H14',
    },
    {
      title: 'AI Agents & Assistants',
      kicker: 'Agents',
      build: 'Agents that answer, decide what comes next and act inside your systems.',
      problem: 'Repetitive questions and approvals that wait on a person to read, decide and click.',
      value: 'Instant responses, consistent decisions, and people only where judgement is needed.',
      tags: ['LangGraph', 'LangChain', 'Claude', 'OpenAI', 'MCP'],
      icon_path: 'M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4zM18.5 15l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z',
    },
    {
      title: 'Custom Software & Platforms',
      kicker: 'Software',
      build: 'Portals, dashboards and internal platforms built where no off-the-shelf product fits.',
      problem: 'Workarounds and spreadsheets that stop scaling as the business grows.',
      value: 'One system shaped around how you actually work and compete.',
      tags: ['Python', 'Node.js', 'React', 'Flutter'],
      icon_path: 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16',
    },
    {
      title: 'Web & Mobile Experiences',
      kicker: 'Experiences',
      build: 'Websites and apps that turn interest into enquiries and customers.',
      problem: 'Slow, dated sites and apps that lose visitors before they get in touch.',
      value: 'Faster pages, clearer journeys and every enquiry landing in your CRM.',
      tags: ['WordPress', 'Shopify', 'Next.js', 'Flutter'],
      icon_path: 'M2 5h13v10H2zM5.5 19h6M8.5 15v4M17 9h5v11h-5zM19.5 17.5h0',
    },
    {
      title: 'CRM & Revenue Systems',
      kicker: 'Revenue',
      build: 'CRM setup, pipelines and reporting that connect marketing, sales and billing.',
      problem: 'Leads, deals and invoices living in separate tools with no shared view.',
      value: 'A clear picture of pipeline and cash, with follow-up that happens on time.',
      tags: ['HubSpot', 'Salesforce', 'Zoho', 'Pipedrive'],
      icon_path: 'M3 4h18l-7 8v6l-4 2v-8z',
    },
    {
      title: 'Search & Growth Marketing',
      kicker: 'Growth',
      build: 'Search, content and campaigns that make you visible in search engines and AI answers.',
      problem: "Good services that customers never find, or can't tell apart from competitors.",
      value: 'More qualified enquiries from people already looking for what you do.',
      tags: ['SEO', 'AEO', 'GEO', 'Google Ads'],
      icon_path: 'M3 17l6-6 4 4 8-8M15 7h6v6',
    },
  ],
};

const pad = (i) => String(i + 1).padStart(2, '0');

const Icon = ({ d, size, width = 1.7 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export default function ServicesSection({ d: apiData }) {
  const d = { ...DEFAULTS, ...(apiData || {}) };
  const labels = { ...DEFAULTS.labels, ...(d.labels || {}) };
  const items = Array.isArray(d.items) && d.items.length ? d.items : DEFAULTS.items;
  const [active, setActive] = useState(0);
  const index = Math.min(active, items.length - 1);
  const cur = items[index];

  const onKey = (e, i) => {
    let n = null;
    if (e.key === 'ArrowDown') n = (i + 1) % items.length;
    if (e.key === 'ArrowUp') n = (i - 1 + items.length) % items.length;
    if (n === null) return;
    e.preventDefault();
    setActive(n);
    document.getElementById(`exo-whatwedo-tab-${n}`)?.focus();
  };

  return (
    <section className="exo-whatwedo" id={d.anchor || 'what-we-do-2'} aria-labelledby="exo-whatwedo-title">
      <div className="exo-whatwedo__inner">
        <header className="exo-whatwedo__head">
          <div className="exo-whatwedo__heading">
            <p className="exo-whatwedo__eyebrow">{d.eyebrow}</p>
            <h2 className="exo-whatwedo__title" id="exo-whatwedo-title">{d.title}</h2>
          </div>
          <p className="exo-whatwedo__intro">{d.intro}</p>
        </header>

        <div className="exo-whatwedo__body">
          <div className="exo-whatwedo__list" role="tablist" aria-orientation="vertical">
            {items.map((it, i) => (
              <button
                key={i}
                id={`exo-whatwedo-tab-${i}`}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-controls="exo-whatwedo-panel"
                tabIndex={i === index ? 0 : -1}
                className={`exo-whatwedo__tab${i === index ? ' exo-whatwedo--active' : ''}`}
                onClick={() => setActive(i)}
                onFocus={() => setActive(i)}
                onKeyDown={(e) => onKey(e, i)}
              >
                <span className="exo-whatwedo__num" aria-hidden="true">{pad(i)}</span>
                <span className="exo-whatwedo__icon"><Icon d={it.icon_path} size={20} /></span>
                <span className="exo-whatwedo__name">{it.title}</span>
                <span className="exo-whatwedo__arrow"><Icon d="M5 12h14M13 6l6 6-6 6" size={22} width={1.8} /></span>
              </button>
            ))}
          </div>

          <div className="exo-whatwedo__panel" id="exo-whatwedo-panel" role="tabpanel" aria-labelledby={`exo-whatwedo-tab-${index}`}>
            <svg className="exo-whatwedo__rings" width="320" height="320" viewBox="0 0 320 320" aria-hidden="true">
              <circle cx="160" cy="160" r="150" />
              <circle cx="160" cy="160" r="105" />
              <circle cx="160" cy="160" r="60" />
            </svg>

            {/* Changing the key replays the animation */}
            <div className="exo-whatwedo__content" key={index}>
              <span className="exo-whatwedo__badge"><Icon d={cur.icon_path} size={26} /></span>
              <p className="exo-whatwedo__kicker">{pad(index)} · {cur.kicker}</p>
              <h3 className="exo-whatwedo__panel-title">{cur.title}</h3>

              <dl className="exo-whatwedo__facts">
                {['build', 'problem', 'value'].map((k) => (
                  <div key={k}>
                    <dt>{labels[k]}</dt>
                    <dd>{cur[k]}</dd>
                  </div>
                ))}
              </dl>

              {Array.isArray(cur.tags) && cur.tags.length > 0 && (
                <ul className="exo-whatwedo__tags">
                  {cur.tags.map((t) => <li key={t}>{t}</li>)}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}