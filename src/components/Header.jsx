
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getHeaderData } from "../services/api";
import "./Header.css";

const Header = () => {
  const [headerData, setHeaderData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);

  // Fetch Header API
  useEffect(() => {
    const fetchHeader = async () => {
      try {
        const data = await getHeaderData();
        setHeaderData(data);
      } catch (error) {
        console.error("Header API Error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchHeader();
  }, []);

  // Sticky header on scroll
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll);

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (loading || !headerData) return null;

  const { site, logo, menu = [], ctas: ctaData, style = {} } = headerData;
  const ctas = Array.isArray(ctaData) ? ctaData : ctaData ? [ctaData] : [];

  // API style variables
  const headerStyles = {
    "--header-height": style["--exdh-h"] || "76px",
    "--header-height-scrolled": style["--exdh-h-scrolled"] || "64px",
    "--logo-height": style["--exdh-logo-h"] || "50px",
    "--logo-height-scrolled": style["--exdh-logo-h-scrolled"] || "42px",
    "--header-max": style["--exdh-max"] || "1280px",
    "--header-blur": style["--exdh-blur"] || "14px",
    "--header-font": "'Open Sans', sans-serif",
    "--header-fs": style["--exdh-fs"] || "14px",
    "--header-fw": style["--exdh-fw"] || 500,
    "--header-text": style["--exdh-text"] || "#3A403A",
    "--header-heading": style["--exdh-heading"] || "#1C1C1C",
    "--header-hover": style["--exdh-hover"] || "#4A7324",
    "--header-bg": style["--exdh-bg"] || "transparent",
    "--header-bg-scrolled": style["--exdh-bg-scrolled"] || "rgba(255,255,255,0.92)",
    "--header-border": style["--exdh-border"] || "transparent",
    "--header-border-scrolled": style["--exdh-border-scrolled"] || "#E1E7D8",
    "--header-accent": style["--exdh-accent"] || "#4A7324",
    "--header-accent-text": style["--exdh-accent-text"] || "#FFFFFF",
    "--header-outline": style["--exdh-outline"] || "#D5E2C3",
    "--header-dd-bg": style["--exdh-dd-bg"] || "#FFFFFF",
    "--header-dd-text": style["--exdh-dd-text"] || "#3A403A",
    "--header-dd-hover": style["--exdh-dd-hover"] || "#EEF5E3",
  };

  // Exclude menu items used as separate CTA buttons
  const navigationItems = menu.filter(
    (item) =>
      !item.classes?.some((className) =>
        className.toLowerCase().includes("constraint-button")
      )
  );

  const desktopCta = ctas.find((item) => item.show_desktop !== false);
  const mobileCta = ctas.find((item) => item.show_mobile !== false);

  // Convert menu URL to React Router path
  const getPath = (item) => {
    const url = item.path || item.url || "/";

    if (item.external || /^https?:\/\//i.test(url)) {
      return url;
    }

    return url.startsWith("/") ? url : `/${url}`;
  };

  const isExternal = (item) => {
    return (
      item.external ||
      /^https?:\/\//i.test(item.url || "") ||
      item.target === "_blank"
    );
  };

  // Recursive menu rendering
  const renderMenu = (items, nested = false) =>
    items.map((item) => {
      const hasChildren =
        Array.isArray(item.children) && item.children.length > 0;

      const external = isExternal(item);
      const path = getPath(item);

      return (
        <div
          className={`nav-item ${hasChildren ? "nav-dropdown" : ""}`}
          key={item.id}
        >
          {hasChildren ? (
            <>
              <button
                type="button"
                className="nav-link nav-dropdown-btn"
                aria-expanded={activeDropdown === item.id}
                onClick={() =>
                  setActiveDropdown(
                    activeDropdown === item.id ? null : item.id
                  )
                }
              >
                {item.title}

                <svg
                  width="10"
                  height="10"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                >
                  <path d="M5 9l7 7 7-7" />
                </svg>
              </button>

              <div
                className={`nav-dropdown-menu ${
                  activeDropdown === item.id ? "dropdown-open" : ""
                }`}
              >
                <div className="nav-dropdown-list">
                  {renderMenu(item.children, true)}
                </div>
              </div>
            </>
          ) : external ? (
            <a
              className="nav-link"
              href={path}
              target={item.target || "_blank"}
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
            >
              {item.title}
            </a>
          ) : path === "#" ? (
            <span className="nav-link nav-static">
              {item.title}
            </span>
          ) : (
            <Link
              className="nav-link"
              to={path}
              onClick={() => {
                setMobileOpen(false);
                setActiveDropdown(null);
              }}
            >
              {item.title}
            </Link>
          )}
        </div>
      );
    });

  // CTA component
  const renderCTA = (cta, className = "") => {
    if (!cta) return null;

    const url = cta.path || cta.url || "/contact";
    const external = cta.external || /^https?:\/\//i.test(url);

    const content = (
      <>
        {cta.label}

        {cta.arrow && (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        )}
      </>
    );

    return external ? (
      <a
        className={`header-cta ${className}`}
        href={url}
        target={cta.target || "_blank"}
        rel="noopener noreferrer"
      >
        {content}
      </a>
    ) : (
      <Link
        className={`header-cta ${className}`}
        to={url.startsWith("/") ? url : `/${url}`}
        onClick={() => setMobileOpen(false)}
      >
        {content}
      </Link>
    );
  };

  return (
    <header
      className={`ex-header ${scrolled ? "is-scrolled" : ""}`}
      style={headerStyles}
    >
      <nav className="ex-nav" aria-label="Main Navigation">

        {/* Logo */}
        <Link
          to={logo?.link?.path || "/"}
          className="ex-logo"
          aria-label={`${site?.name || "Home"} home`}
        >
          <img
            src={logo?.url}
            alt={logo?.alt || site?.name || "Logo"}
          />
        </Link>

        {/* Desktop Menu */}
        <div className="desktop-navigation">
          {renderMenu(navigationItems)}
        </div>

        {/* Header Actions */}
        <div className="header-actions">

          {renderCTA(desktopCta, "desktop-cta")}

          {/* Mobile Toggle */}
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => {
              setMobileOpen(!mobileOpen);
              setActiveDropdown(null);
            }}
          >
            {mobileOpen ? (
              <svg width="20" height="20" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>

        {/* Mobile Navigation */}
        <div className={`mobile-navigation ${mobileOpen ? "open" : ""}`}>
          <div className="mobile-navigation-links">
            {renderMenu(navigationItems)}
          </div>

          {renderCTA(mobileCta, "mobile-cta")}
        </div>

      </nav>
    </header>
  );
};

export default Header;
