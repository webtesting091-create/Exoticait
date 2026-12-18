
export const WP_BASE_URL =
  import.meta.env.VITE_WP_BASE_URL || "https://app.exoticaitsolutions.com/wp-json";

export const HEADER_API =
  `${WP_BASE_URL}/exotica/v1/header`;

export const HOME_API =
  `${WP_BASE_URL}/exotica/v1/home`;

export const PAGES_API =
  `${WP_BASE_URL}/wp/v2/pages`;

// Set this to your actual WordPress homepage page slug.
// Example: "home", "homepage", etc.
const HOME_PAGE_SLUG = "home";

export const getHeaderData = async () => {
  const url = new URL(HEADER_API);
  url.searchParams.set("_", Date.now().toString());

  const response = await fetch(url, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Header API request failed: ${response.status}`);
  }

  return response.json();
};

// Normalize URLs for matching
const normalizePath = (path) => {
  const cleanPath = decodeURIComponent(path || "/")
    .split("?")[0]
    .split("#")[0];

  if (cleanPath === "/") return "/";

  return cleanPath.replace(/\/+$/, "");
};

// Get a page using its complete URL path
export const getPageByPath = async (pathname) => {
  const normalizedPath = normalizePath(pathname);

  const segments = normalizedPath.split("/").filter(Boolean);
  const slug = segments[segments.length - 1];

  if (!slug) return null;

  const url =
    `${PAGES_API}?slug=${encodeURIComponent(slug)}` +
    `&per_page=100&_embed`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("WordPress page request failed");
  }

  const pages = await response.json();

  // Match complete permalink, including parent pages
  const matchingPage = pages.find((page) => {
    const pagePath = new URL(page.link).pathname;
    return normalizePath(pagePath) === normalizedPath;
  });

  return matchingPage || null;
};

// Get homepage
export const getHomePage = async () => {
  if (!HOME_PAGE_SLUG || HOME_PAGE_SLUG === "home") {
    // Change HOME_PAGE_SLUG to your actual homepage slug.
  }

  const response = await fetch(
    `${PAGES_API}?slug=${encodeURIComponent(HOME_PAGE_SLUG)}&_embed`
  );

  if (!response.ok) {
    throw new Error("Homepage request failed");
  }

  const pages = await response.json();

  return pages.length ? pages[0] : null;
};
