import { useEffect, useRef, useState } from 'react';
import { WP_BASE_URL } from '../services/api';
import './Contact.css';

const API = `${WP_BASE_URL}/exo/v1/contact`;

function Reveal({ children, delay = 0, className = '' }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`xct-reveal ${seen ? 'is-seen' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

function Field({ t, name, type = 'text', options, long, optional, error, auto }) {
  const props = { name, required: !optional, 'aria-invalid': !!error };
  return (
    <label className={`xct-field ${long ? 'xct-field--wide' : ''}`}>
      <span>{t[`label_${name}`]}{!optional && <em aria-hidden="true"> *</em>}</span>
      {options ? (
        <select {...props} defaultValue="">
          <option value="" disabled>Please select</option>
          {options.split('\n').map((o) => o.trim()).filter(Boolean).map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : long ? <textarea {...props} rows={4} maxLength={4000} /> : <input {...props} type={type} autoComplete={auto} maxLength={200} />}
      {error && <small className="xct-error">{error}</small>}
    </label>
  );
}

function ContactForm({ t }) {
  const [state, setState] = useState({ status: 'idle' });
  const errors = state.fields ?? {};

  async function submit(event) {
    event.preventDefault();
    // A URL-encoded body is a "simple" request, so the browser sends no CORS preflight
    const data = new URLSearchParams(new FormData(event.currentTarget));
    setState({ status: 'sending' });
    let res, text;
    try {
      res = await fetch(API, { method: 'POST', body: data });
      text = await res.text();
    } catch (error) {
      console.error('Contact form request failed:', API, error);
      setState({ status: 'error', message: 'Could not reach the server. Please try again.' });
      return;
    }
    try {
      const body = JSON.parse(text.slice(text.indexOf('{'))); // skips any PHP warning printed before the JSON
      if (res.ok && body.ok) setState({ status: 'sent' });
      else setState({ status: 'error', message: body.message, fields: body.data?.fields });
    } catch {
      console.error('Contact form bad response:', res.status, text.slice(0, 1000));
      setState({ status: 'error', message: `The server returned an error (${res.status}). Please try again later.` });
    }
  }

  if (state.status === 'sent') return <p className="xct-success" role="status">{t.success}</p>;
  const f = (name, extra) => <Field t={t} name={name} error={errors[name]} {...extra} />;
  return (
    <form className="xct-form" onSubmit={submit}>
      {f('firstName', { auto: 'given-name' })}
      {f('lastName', { auto: 'family-name' })}
      {f('company', { auto: 'organization' })}
      {f('email', { type: 'email', auto: 'email' })}
      {f('phone', { type: 'tel', auto: 'tel', optional: true })}
      {f('website', { auto: 'url', optional: true })}
      {f('lookingFor', { options: t.opt_lookingFor })}
      {f('role', { options: t.opt_role })}
      {f('challenge', { long: true })}
      {f('aiUsage', { options: t.opt_aiUsage })}
      {f('start', { options: t.opt_start })}
      {f('additional', { long: true, optional: true })}
      <label className="xct-check"><input type="checkbox" name="consent" /><span>{t.consent}</span></label>
      <p className="xct-note">See our <a href="/privacy-policy">Privacy Policy</a> and <a href="/terms">Terms</a>. Fields marked * are required.</p>
      {state.status === 'error' && <p className="xct-error xct-field--wide" role="alert">{state.message}</p>}
      <div className="xct-field--wide"><button className="xct-button" type="submit" disabled={state.status === 'sending'}>{state.status === 'sending' ? 'Sending…' : t.button}</button></div>
    </form>
  );
}

export default function Contact() {
  const [t, setT] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    fetch(API).then((r) => (r.ok ? r.json() : Promise.reject())).then(setT).catch(() => setFailed(true));
  }, []);

  if (!t) return <main className="xct-page xct-wrap"><p>{failed ? 'This page could not load. Refresh to try again.' : 'Loading…'}</p></main>;
  return (
    <main className="xct-page">
      <header className="xct-hero">
        <div className="xct-wrap xct-rise">
          <p className="xct-eyebrow">{t.eyebrow}</p>
          <h1 className="xct-title">{t.title}</h1>
        </div>
      </header>
      <section className="xct-wrap xct-steps">
        {[1, 2, 3].map((n) => (
          <Reveal key={n} delay={(n - 1) * 100}>
            <article className="xct-step">
              <span className="xct-step__number">{n}</span>
              <h2>{t[`step${n}_title`]}</h2>
              <p>{t[`step${n}_text`]}</p>
            </article>
          </Reveal>
        ))}
      </section>
      <section className="xct-band">
        <div className="xct-wrap xct-layout">
          <Reveal>
            <p className="xct-lead">{t.lead}</p>
            <ContactForm t={t} />
          </Reveal>
          <aside className="xct-details">
            <h2>{t.details_title}</h2>
            <dl>
              <dt>Email</dt><dd><a href={`mailto:${t.info_email}`}>{t.info_email}</a></dd>
              <dt>Phone</dt><dd><a href={`tel:${t.info_phone.replace(/(?!^\+)\D/g, '')}`}>{t.info_phone}</a></dd>
              <dt>Hours</dt><dd>{t.hours}</dd>
              <dt>Follow us</dt>
              <dd className="xct-social">{['facebook', 'linkedin', 'instagram'].map((k) => t[k] && <a key={k} href={t[k]} target="_blank" rel="noopener noreferrer">{k === 'linkedin' ? 'LinkedIn' : k[0].toUpperCase() + k.slice(1)}</a>)}</dd>
            </dl>
          </aside>
        </div>
      </section>
    </main>
  );
}