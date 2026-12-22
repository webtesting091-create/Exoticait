import { useEffect, useState } from 'react';
import { WP_BASE_URL } from '../services/api';
import './Footer.css';

/**
 * Footer.jsx — fully dynamic footer driven by the "Exotica Dynamic Footer" WordPress plugin.
 * All styling lives in Footer.css (imported above).
 *
 *   <Footer />                                   // same-origin WP (uses window.wpApiSettings.root or /wp-json/)
 *   <Footer endpoint="https://cms.site.com/wp-json/exotica/v1/footer" />   // headless / different domain
 *   <Footer linkComponent={Link} />              // react-router: internal links ("/…") render <Link to="…">
 */

const isExternal = (url = '') => /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(url);

const PUBLIC_LEGAL_URLS = {
  '/privacy-policy': 'https://exoticaitsolutions.com/privacy-policy/',
  '/privacy-policy/': 'https://exoticaitsolutions.com/privacy-policy/',
  '/terms': 'https://exoticaitsolutions.com/terms-and-conditions/',
  '/terms/': 'https://exoticaitsolutions.com/terms-and-conditions/',
};

function resolveEndpoint(endpoint) {
  if (endpoint) return endpoint;
  const root =
    (typeof window !== 'undefined' && window.wpApiSettings && window.wpApiSettings.root) || WP_BASE_URL;
  return root.replace(/\/?$/, '/') + 'exotica/v1/footer';
}

function useFooterData(endpoint) {
  const [data, setData] = useState(
    () => (typeof window !== 'undefined' && window.__EXOTICA_FOOTER__) || null
  );

  useEffect(() => {
    const ctrl = new AbortController();
    const url = new URL(resolveEndpoint(endpoint), window.location.origin);
    url.searchParams.set('_', Date.now().toString());

    fetch(url, {
      signal: ctrl.signal,
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
      .then((r) => {
        if (!r.ok) throw new Error('Footer request failed: ' + r.status);
        return r.json();
      })
      .then(setData)
      .catch((err) => {
        if (err.name !== 'AbortError') console.warn('[Footer]', err);
      });
    return () => ctrl.abort();
  }, [endpoint]);

  return data;
}

function SmartLink({ link, linkComponent: LinkComp, className }) {
  const { url = '', label, new_tab: newTab } = link;
  const destination = PUBLIC_LEGAL_URLS[url] || url;
  const external = isExternal(destination);

  if (newTab) {
    return (
      <a href={destination} target="_blank" rel="noopener noreferrer" className={className}>
        {label}
      </a>
    );
  }
  if (LinkComp && !external && destination.startsWith('/')) {
    return (
      <LinkComp to={destination} className={className}>
        {label}
      </LinkComp>
    );
  }
  return (
    <a href={destination || '#'} className={className}>
      {label}
    </a>
  );
}

export default function Footer({ endpoint, linkComponent }) {
  const data = useFooterData(endpoint);

  if (!data) {
    return <footer className="exo-footer exo-footer--loading" aria-hidden="true" />;
  }

  const { brand = {}, presence = {}, contact = {}, columns = [], bottom = {} } = data;
  const presenceItems = presence.items || [];
  const hasBrand = brand.logo_url || brand.tagline || brand.badge_url;
  const hasContact = contact.email || contact.phone || (contact.cta_label && contact.cta_url);
  const hasPresence = presence.heading || presenceItems.length > 0;
  const copyright = (bottom.copyright || '').replace(/\{year\}/g, String(new Date().getFullYear()));
  const bottomLinks = bottom.links || [];

  return (
    <footer className="exo-footer">
      <div className="exo-footer__inner">
        {(hasBrand || hasPresence || hasContact) && (
          <div className="exo-footer__top">
            {hasBrand && (
              <div className="exo-footer__brand">
                {brand.logo_url && (
                  <img
                    className="exo-footer__logo"
                    src={brand.logo_url}
                    alt={brand.logo_alt || ''}
                    style={{ height: `${brand.logo_height || 60}px` }}
                  />
                )}
                {brand.tagline && <p className="exo-footer__tagline">{brand.tagline}</p>}
                {brand.badge_url && (
                  <img
                    className="exo-footer__badge"
                    src={brand.badge_url}
                    alt={brand.badge_alt || ''}
                    style={{ width: `${brand.badge_width || 280}px` }}
                  />
                )}
              </div>
            )}

            {hasPresence && (
              <div className="exo-footer__presence">
                {presence.heading && <p className="exo-footer__label">{presence.heading}</p>}
                {presenceItems.map((it, i) => (
                  <div key={`${it.title}-${i}`}>
                    <p className="disp exo-footer__place-title">{it.title}</p>
                    {it.subtitle && <p className="exo-footer__place-sub">{it.subtitle}</p>}
                  </div>
                ))}
              </div>
            )}

            {hasContact && (
              <div className="exo-footer__contact">
                {contact.heading && <p className="exo-footer__label">{contact.heading}</p>}
                {contact.email && (
                  <a className="exo-footer__contact-link" href={`mailto:${contact.email}`}>
                    {contact.email}
                  </a>
                )}
                {contact.phone && (
                  <a
                    className="exo-footer__contact-link"
                    href={`tel:${contact.phone_href || contact.phone.replace(/[^0-9+]/g, '')}`}
                  >
                    {contact.phone}
                  </a>
                )}
                {contact.cta_label && contact.cta_url && (
                  <SmartLink
                    link={{ label: contact.cta_label, url: contact.cta_url }}
                    linkComponent={linkComponent}
                    className="btn btnp exo-footer__cta"
                  />
                )}
              </div>
            )}
          </div>
        )}

        {columns.length > 0 && (
          <div className="exo-footer__columns">
            {columns.map((col, ci) => (
              <div className="exo-footer__col" key={`${col.heading}-${ci}`}>
                {col.heading && <p className="exo-footer__label">{col.heading}</p>}
                {(col.links || []).map((l, li) => (
                  <SmartLink key={`${l.label}-${li}`} link={l} linkComponent={linkComponent} />
                ))}
              </div>
            ))}
          </div>
        )}

        <div className="exo-footer__bottom">
          <span>{copyright}</span>
          {bottomLinks.length > 0 && (
            <span className="footer-links exo-footer__bottom-links">
              {bottomLinks.map((l, i) => (
                <SmartLink key={`${l.label}-${i}`} link={l} linkComponent={linkComponent} />
              ))}
            </span>
          )}
        </div>
      </div>
    </footer>
  );
}