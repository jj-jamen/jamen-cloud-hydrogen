import type { ReactNode } from "react";
import { NavLink } from "react-router";

/** A link to a page of this site, marked when it is the current one, or to any other address. */
export function SiteLink({ href, children }: { href: string; children: ReactNode }) {
  return href.startsWith("/") ? <NavLink to={href}>{children}</NavLink> : <a href={href}>{children}</a>;
}
