"use client";

import { useLang } from "@/lib/i18n";
import { Icon } from "@/components/Icon";

const LINKS: [string, string][] = [
  ["/restaurants", "nav.cuisine"],
  ["/artisans", "nav.artisans"],
  ["/evenements", "nav.events"],
  ["/services", "nav.services"],
];

// Barre de navigation sobre pour les sous-pages (logo + catalogue)
export default function SubNav({ current }: { current: string }) {
  const { t } = useLang();
  return (
    <div className="subnav">
      <div className="wrap subnav-in">
        <a href="/" className="subnav-logo">Tadaa<span style={{ color: "var(--brand-accent)" }}>.</span></a>
        <nav className="subnav-links" aria-label={t("sib.explore")}>
          {LINKS.filter(([href]) => href !== current).map(([href, key]) => (
            <a key={href} href={href}>{t(key)}</a>
          ))}
        </nav>
        <a href="/compte" className="icon-btn" aria-label={t("menu.account")}><Icon name="user" size={17} /></a>
      </div>
    </div>
  );
}
