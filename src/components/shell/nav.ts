export const NAV_ITEMS = [
  { href: "/", label: "今天" },
  { href: "/timeline", label: "年表" },
  { href: "/notes", label: "筆記" },
  { href: "/badges", label: "獎章" },
] as const;

export type NavItem = (typeof NAV_ITEMS)[number];

export function isReadingRoute(pathname: string): boolean {
  return pathname.startsWith("/r/");
}

const ENTITY_ROUTES = ["/people/", "/places/", "/events/"];

export function isEntityRoute(pathname: string): boolean {
  return ENTITY_ROUTES.some((prefix) => pathname.startsWith(prefix));
}

export function isSettingsRoute(pathname: string): boolean {
  return pathname === "/settings" || pathname.startsWith("/settings/");
}

export function activeNavHref(pathname: string): NavItem["href"] | null {
  if (pathname === "/" || isReadingRoute(pathname)) return "/";
  const match = NAV_ITEMS.find(
    ({ href }) =>
      href !== "/" && (pathname === href || pathname.startsWith(`${href}/`)),
  );
  return match?.href ?? null;
}
