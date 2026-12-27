import type { ReactNode } from "react";
import Image from "next/image";
import Head from "next/head";
import logoDark from "@assets/images/logo-experience-black.png";
import styles from "@assets/css/contract-public.module.css";

interface PublicPageShellProps<Id extends string> {
  /** Left out while it is unknown whether the link is a quote or a contract. */
  title?: string;
  /** Without a brand the page belongs to Brillipoint. */
  brand?: { name: string; logoUrl: string | null };
  tabs?: { id: Id; label: string }[];
  activeTab?: Id;
  onSelectTab?: (id: Id) => void;
  children: ReactNode;
}

/** Header, tabs and mobile navigation shared by the public quote and contract. */
export const PublicPageShell = <Id extends string>({
  title,
  brand,
  tabs = [],
  activeTab,
  onSelectTab,
  children,
}: PublicPageShellProps<Id>) => {
  const brandName = brand?.name ?? "Brillipoint";

  const tabButtons = (base: string, active: string) =>
    tabs.map(({ id, label }) => (
      <button
        key={id}
        type="button"
        aria-current={activeTab === id ? "true" : undefined}
        className={[base, activeTab === id ? active : ""].join(" ")}
        onClick={() => onSelectTab?.(id)}
      >
        {label}
      </button>
    ));

  return (
    <div className={styles.contractPublicContainer}>
      <Head>
        <title>{title ? `${title} | ${brandName}` : brandName}</title>
      </Head>
      {title && (
        <div className={styles.stickyHeader}>
          <div className={styles.contentMax}>
            <header className={[styles.header, styles.headerSticky].join(" ")}>
              <div className={styles.headerTitleRow}>
                {!brand ? (
                  <Image
                    src={logoDark}
                    alt="Brillipoint"
                    width={36}
                    height={36}
                    className={styles.headerLogo}
                  />
                ) : brand.logoUrl ? (
                  <img
                    src={brand.logoUrl}
                    alt={brand.name}
                    style={{ height: 36 }}
                  />
                ) : (
                  <strong>{brand.name}</strong>
                )}
                <h1 className={styles.title}>{title}</h1>
              </div>

              {/* Desktop: underline tabs in header */}
              {tabs.length > 0 && (
                <div className={styles.tabsWrap}>
                  <div className={styles.tabPillsRow}>
                    {tabButtons(styles.tabPill, styles.tabPillActive)}
                  </div>
                </div>
              )}
            </header>
          </div>
        </div>
      )}

      {children}

      {/* Mobile: fixed bottom nav */}
      {tabs.length > 0 && (
        <nav className={styles.bottomNav} aria-label="Secciones">
          {tabButtons(styles.bottomNavPill, styles.bottomNavPillActive)}
        </nav>
      )}
    </div>
  );
};
