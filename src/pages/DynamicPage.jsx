
import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { getPageByPath, getHomePage } from "../services/api";
import "./DynamicPage.css";

const DynamicPage = () => {
  const location = useLocation();

  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const fetchPage = async () => {
      setLoading(true);
      setError(false);
      setPage(null);

      try {
        let data;

        if (location.pathname === "/") {
          data = await getHomePage();
        } else {
          data = await getPageByPath(location.pathname);
        }

        if (!data) {
          throw new Error("Page not found");
        }

        if (!cancelled) {
          setPage(data);
        }
      } catch (err) {
        console.error("Page API Error:", err);

        if (!cancelled) {
          setError(true);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchPage();

    return () => {
      cancelled = true;
    };
  }, [location.pathname]);

  if (loading) {
    return (
      <div className="page-loader">
        <div className="loader-spinner"></div>
        <p>Loading page...</p>
      </div>
    );
  }

  if (error || !page) {
    return (
      <div className="page-not-found">
        <h1>404</h1>
        <h2>Page Not Found</h2>
        <p>The page you are looking for does not exist.</p>
      </div>
    );
  }

  const featuredImage =
    page._embedded?.["wp:featuredmedia"]?.[0]?.source_url;

  return (
    <main className="dynamic-page">

      {/* Page Title */}
      <section className="page-header">
        <div className="page-container">
          <h1
            dangerouslySetInnerHTML={{
              __html: page.title?.rendered || "",
            }}
          />

          {page.excerpt?.rendered && (
            <div
              className="page-excerpt"
              dangerouslySetInnerHTML={{
                __html: page.excerpt.rendered,
              }}
            />
          )}
        </div>
      </section>

      {/* Featured Image */}
      {featuredImage && (
        <div className="page-featured-image">
          <img src={featuredImage} alt="" />
        </div>
      )}

      {/* WordPress Page Content */}
      <section className="page-container page-body">
        <div
          className="wordpress-content"
          dangerouslySetInnerHTML={{
            __html: page.content?.rendered || "",
          }}
        />
      </section>

    </main>
  );
};

export default DynamicPage;
