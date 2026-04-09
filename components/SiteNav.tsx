"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./SiteNav.module.css";

const NAV_ITEMS = [
  { href: "/", label: "League" },
  { href: "/teams", label: "Teams" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/signin", label: "Sign In" },
  { href: "/signup", label: "Sign Up" },
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteNav() {
  const pathname = usePathname();

  return (
    <header className={styles.wrap}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand}>
          Dynasty Hub
        </Link>

        <nav className={styles.nav} aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.link} ${active ? styles.active : ""}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
