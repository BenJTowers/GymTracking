"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, History, ChartNoAxesCombined, Layers3 } from "lucide-react";
const links = [
  ["/dashboard", "Home", House],
  ["/history", "History", History],
  ["/analytics", "Analytics", ChartNoAxesCombined],
  ["/settings/templates", "Templates", Layers3],
] as const;
export function Navigation() {
  const path = usePathname();
  return (
    <nav aria-label="Main">
      {links.map(([href, label, Icon]) => (
        <Link key={label} href={href} aria-current={path.startsWith(href) ? "page" : undefined}>
          <Icon />
          {label}
        </Link>
      ))}
    </nav>
  );
}
