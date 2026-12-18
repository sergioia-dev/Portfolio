import { Link } from "react-router-dom";
import { PageLayout } from "../../shared/components/PageLayout/PageLayout";
import type { PageLayoutProps } from "../../shared/components/PageLayout/PageLayout";
import { termsText } from "./termsText";
import styles from "./Terms.module.css";

const CONTACT_EMAIL = "sergioidarraga2110@gmail.com";
const WEBSITE_URL = "https://sergioia.dev";

export function Terms({
  language,
  handleLanguage,
  theme,
  handleTheme,
}: PageLayoutProps) {
  const text = termsText[language];

  return (
    <PageLayout
      language={language}
      handleLanguage={handleLanguage}
      theme={theme}
      handleTheme={handleTheme}
    >
      <article className={styles.terms}>
        <h1>{text.title}</h1>
        <p className={styles.updated}>{text.lastUpdated}</p>
        <p>{text.intro}</p>

        <section>
          <h2>{text.serviceHeading}</h2>
          <p>{text.serviceParagraph}</p>
        </section>

        <section>
          <h2>{text.accountsHeading}</h2>
          <p>{text.accountsIntro}</p>
          <ul>
            {text.accountsItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>
            {text.accountsPrivacyPrefix}{" "}
            <Link to="/privacy">{text.accountsPrivacyLinkLabel}</Link>
            {text.accountsPrivacyOutro}
          </p>
        </section>

        <section>
          <h2>{text.intellectualPropertyHeading}</h2>
          <p>{text.intellectualPropertyParagraph}</p>
        </section>

        <section>
          <h2>{text.acceptableUseHeading}</h2>
          <p>{text.acceptableUseIntro}</p>
          <ul>
            {text.acceptableUseItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section>
          <h2>{text.thirdPartyLinksHeading}</h2>
          <p>{text.thirdPartyLinksParagraph}</p>
        </section>

        <section>
          <h2>{text.liabilityHeading}</h2>
          <p>{text.liabilityParagraph}</p>
        </section>

        <section>
          <h2>{text.terminationHeading}</h2>
          <p>{text.terminationParagraph}</p>
        </section>

        <section>
          <h2>{text.changesHeading}</h2>
          <p>{text.changesParagraph}</p>
        </section>

        <section>
          <h2>{text.governingLawHeading}</h2>
          <p>{text.governingLawParagraph}</p>
        </section>

        <section>
          <h2>{text.contactHeading}</h2>
          <p>
            {text.contactIntro}
            <br />
            {text.contactName}
            <br />
            {text.contactEmailLabel}{" "}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            <br />
            {text.contactWebsiteLabel}{" "}
            <a href={WEBSITE_URL} target="_blank" rel="noreferrer">
              {WEBSITE_URL}
            </a>
          </p>
        </section>
      </article>
    </PageLayout>
  );
}
