import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Link, Navigate, useLocation, useParams } from "react-router-dom";

import Header from "./components/Header";
import Homepage from "./pages/Hompage";
import Footer from "./components/Footer";
import ServicesPage from "./pages/ServicesPage";
import CaseStudies from "./pages/CaseStudies";
import ServiceDetailPage from "./pages/ServiceDetailPage";
import IndustryPage from "./pages/IndustryPage";
import AboutPage from "./pages/AboutPage";
import Contact from "./pages/Contact";
// import SectionScrollEffects from "./components/SectionScrollEffects";
import "./App.css";
import Blog from "./pages/Blog";

/** Scrolls to the top on every page change (but leaves #hash links alone). */
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

/** Overview page: /services */
function ServicesRoute() {
  return <ServicesPage linkComponent={Link} />;
}

const SERVICE_SLUG_ALIASES = {
  "ai-and-agentic-solutions": "ai-agentic-solutions",
};

/** Detail page: /services/:slug (for example /services/ai-agentic-solutions) */
function ServiceDetailRoute() {
  const { slug } = useParams();
  const canonicalSlug = SERVICE_SLUG_ALIASES[slug];
  if (canonicalSlug) return <Navigate to={`/services/${canonicalSlug}`} replace />;

  // The key makes React rebuild the page when you move between services,
  // so the hero and scroll animations play again for each service.
  return <ServiceDetailPage key={slug} slug={slug} linkComponent={Link} allServicesUrl="/services" />;
}

const INDUSTRY_SLUGS = ["construction", "property-management", "real-estate", "home-field-services"];

/** Industries added later in WordPress: /industries/:slug */
function IndustryDetailRoute() {
  const { slug } = useParams();
  if (INDUSTRY_SLUGS.includes(slug)) return <Navigate to={`/${slug}`} replace />;
  return <IndustryPage key={slug} slug={slug} />;
}

function NotFound() {
  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "140px 24px", textAlign: "center" }}>
      <h1 style={{ margin: "0 0 12px" }}>Page not found</h1>
      <p style={{ margin: "0 0 24px" }}>We could not find the page you were looking for.</p>
      <Link to="/">Back to home</Link>
    </div>
  );
}

function AppContent() {
  return (
    <>
      <ScrollToTop />
      <SectionScrollEffects />
      <Header />

      <Routes>
        <Route path="/" element={<Homepage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/services" element={<ServicesRoute />} />
        <Route path="/case-studies/*" element={<CaseStudies />} />
        <Route path="/blog/*" element={<Blog />} />

        <Route path="/services/:slug" element={<ServiceDetailRoute />} />
        {INDUSTRY_SLUGS.map((slug) => (
          <Route key={slug} path={`/${slug}`} element={<IndustryPage key={slug} slug={slug} />} />
        ))}
        <Route path="/industries/:slug" element={<IndustryDetailRoute />} />
        {/* Add more pages here, for example /case-studies and /contact (the WordPress CTA links to them) */}
        <Route path="*" element={<NotFound />} />
      </Routes>

      <Footer />
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;