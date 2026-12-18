import { PageLayout } from "../../shared/components/PageLayout/PageLayout";
import type { PageLayoutProps } from "../../shared/components/PageLayout/PageLayout";
import { privacyText } from "./privacyText";
import styles from "./Privacy.module.css";

const CONTACT_EMAIL = "sergioidarraga2110@gmail.com";
const GOOGLE_PERMISSIONS_URL = "https://myaccount.google.com/permissions";
const GOOGLE_API_POLICY_URL =
  "https://developers.google.com/terms/api-services-user-data-policy";

export function Privacy({
  language,
  handleLanguage,
  theme,
  handleTheme,
}: PageLayoutProps) {
  const text = privacyText[language];

  return (
    <PageLayout
      language={language}
      handleLanguage={handleLanguage}
      theme={theme}
      handleTheme={handleTheme}
    >
      <article className={styles.privacy}>
        <h1>{text.title}</h1>
        <p className={styles.updated}>{text.lastUpdated}</p>
        <p>{text.intro}</p>

        <section>
          <h2>{text.scopeHeading}</h2>
          <p>{text.scopeIntro}</p>
          <ul>
            {text.scopeItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>{text.scopeOutro}</p>
        </section>

        <section>
          <h2>{text.useHeading}</h2>
          <p>{text.useParagraph}</p>
        </section>

        <section>
          <h2>{text.sharingHeading}</h2>
          <p>{text.sharingParagraph}</p>
        </section>

        <section>
          <h2>{text.storageHeading}</h2>
          <p>{text.storageParagraph}</p>
        </section>

        <section>
          <h2>{text.retentionHeading}</h2>
          <p>{text.retentionIntro}</p>
          <p>
            {text.revocationPrefix}{" "}
            <a
              href={GOOGLE_PERMISSIONS_URL}
              target="_blank"
              rel="noreferrer"
            >
              {text.revocationLinkLabel}
            </a>
            .
          </p>
        </section>

        <section>
          <h2>{text.googlePolicyHeading}</h2>
          <p>
            {text.googlePolicyIntro}{" "}
            <a
              href={GOOGLE_API_POLICY_URL}
              target="_blank"
              rel="noreferrer"
            >
              {text.googlePolicyLinkLabel}
            </a>
            .
          </p>
          <p>{text.limitedUse}</p>
        </section>

        <section>
          <h2>{text.changesHeading}</h2>
          <p>{text.changesParagraph}</p>
        </section>

        <section>
          <h2>{text.contactHeading}</h2>
          <p>
            {text.contactIntro}{" "}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </p>
        </section>
      </article>
    </PageLayout>
  );
}
