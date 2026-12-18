import type { ChangeEventHandler, ReactNode } from "react";
import { Link } from "react-router-dom";
import { StaticAside } from "../StaticAside/StaticAside";
import { staticAsideText } from "../StaticAside/staticAsideText";
import type { Language, Theme } from "../../types";
import styles from "./PageLayout.module.css";

export interface PageLayoutProps {
  language: Language;
  handleLanguage: ChangeEventHandler<HTMLSelectElement>;
  theme: Theme;
  handleTheme: ChangeEventHandler<HTMLSelectElement>;
}

interface LayoutProps extends PageLayoutProps {
  children: ReactNode;
  rail?: ReactNode;
  showAside?: boolean;
}

export function PageLayout({
  language,
  handleLanguage,
  theme,
  handleTheme,
  showAside = true,
  rail,
  children,
}: LayoutProps) {
  const gridClass = rail
    ? `${styles.gridPage} ${styles.gridPageWithRail} ${theme}`
    : `${styles.gridPage} ${theme}`;
  const privacyLabel = staticAsideText[language].privacyUrl;
  const termsLabel = staticAsideText[language].termsUrl;
  const ownerEmail = "sergioidarraga2110@gmail.com";
  const contactLabel = staticAsideText[language].contactUrl;
  const footer = (
    <footer className={styles.footer}>
      <Link to="/privacy">{privacyLabel}</Link>
      <Link to="/terms">{termsLabel}</Link>
      <a href={`mailto:${ownerEmail}`}>{contactLabel}</a>
    </footer>
  );

  if (!showAside) {
    return (
      <article className={`${styles.singlePage} ${theme}`}>
        <section className={styles.sectionArea}>{children}</section>
        {footer}
      </article>
    );
  }

  return (
    <article className={gridClass}>
      <StaticAside
        language={language}
        handleLanguage={handleLanguage}
        theme={theme}
        handleTheme={handleTheme}
      />
      <section className={styles.sectionArea}>{children}</section>
      {rail ? <aside className={styles.railArea}>{rail}</aside> : null}
      {footer}
    </article>
  );
}
