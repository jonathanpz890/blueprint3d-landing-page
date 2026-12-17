/** Each screen has one canonical URL. Navigation always loads a new document. */
export const PAGE_PATHS = {
  home: "/",
  modeling: "/modeling",
  explore: "/explore",
  quote: "/quote",
  products: "/products",
  showcase: "/showcase",
  blog: "/blog",
  contact: "/contact",
  terms: "/terms",
  privacy: "/privacy",
  refunds: "/refunds",
  management: "/management",
} as const;

export const MANAGEMENT_TABS = [
  "overview",
  "orders",
  "modeling",
  "customers",
  "filaments",
  "gallery",
  "products",
  "articles",
  "analytics",
] as const;
export type ManagementTab = (typeof MANAGEMENT_TABS)[number];
export type PageName = keyof typeof PAGE_PATHS | "product" | "blog-article" | "not-found";
export interface ResolvedRoute {
  page: PageName;
  params: { slug?: string; tab?: ManagementTab; productId?: string } | null;
}

export function managementPath(tab: ManagementTab): string {
  return tab === "overview" ? "/management" : `/management/${tab}`;
}

export function pagePath(
  page: string,
  params?: { slug?: string } | null,
): string {
  if (page === "product") {
    if (!params?.slug) throw new Error("Product navigation requires a slug");
    return `/products/${encodeURIComponent(params.slug)}`;
  }
  if (page === "blog-article") {
    if (!params?.slug) throw new Error("Article navigation requires a slug");
    return `/blog/${encodeURIComponent(params.slug)}`;
  }
  if (!Object.hasOwn(PAGE_PATHS, page))
    throw new Error(`Unknown page: ${page}`);
  return PAGE_PATHS[page as keyof typeof PAGE_PATHS];
}

export function resolveRoute(pathname: string): ResolvedRoute {
  const path = pathname.replace(/\/+$/, "") || "/";
  for (const [page, url] of Object.entries(PAGE_PATHS)) {
    if (url === path)
      return {
        page: page as keyof typeof PAGE_PATHS,
        params: page === "management" ? { tab: "overview" } : null,
      };
  }
  const productMatch = path.match(/^\/products\/([^/]+)$/);
  if (productMatch) {
    try {
      return {
        page: "product",
        params: { slug: decodeURIComponent(productMatch[1]) },
      };
    } catch {
      return { page: "not-found", params: null };
    }
  }
  const articleMatch = path.match(/^\/blog\/([^/]+)$/);
  if (articleMatch) {
    try {
      return { page: "blog-article", params: { slug: decodeURIComponent(articleMatch[1]) } };
    } catch {
      return { page: "not-found", params: null };
    }
  }
  const editorMatch = path.match(/^\/management\/products\/(new|[^/]+\/edit)$/);
  if (editorMatch) {
    try {
      return {
        page: "management",
        params: {
          tab: "products",
          productId: decodeURIComponent(editorMatch[1].replace(/\/edit$/, "")),
        },
      };
    } catch {
      return { page: "not-found", params: null };
    }
  }
  const managementMatch = path.match(/^\/management\/([^/]+)$/);
  if (
    managementMatch &&
    MANAGEMENT_TABS.some(
      (tab) => tab !== "overview" && tab === managementMatch[1],
    )
  ) {
    return {
      page: "management",
      params: { tab: managementMatch[1] as ManagementTab },
    };
  }
  return { page: "not-found", params: null };
}
