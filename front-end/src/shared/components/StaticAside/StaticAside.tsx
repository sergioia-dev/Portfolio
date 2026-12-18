import type { ChangeEventHandler } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/authContext";
import meImg from "../../../assets/me.webp";
import { useUser, type UserStatus } from "../../hooks/useUser";
import { staticAsideText } from "./staticAsideText";
import type { Language, Theme, User } from "../../types";
import styles from "./StaticAside.module.css";

interface StaticAsideProps {
  language: Language;
  handleLanguage: ChangeEventHandler<HTMLSelectElement>;
  theme: Theme;
  handleTheme: ChangeEventHandler<HTMLSelectElement>;
}

interface AsideLink {
  icon: string;
  href: string;
  label: string;
}

interface AsideIdentity {
  name: string;
  image: string;
  links: AsideLink[];
}

const FALLBACK_IDENTITY: AsideIdentity = {
  name: "Sergio IA",
  image: meImg,
  links: [
    {
      icon: "github",
      href: "https://github.com/sergioia-dev",
      label: "GitHub",
    },
    {
      icon: "linkedin",
      href: "https://www.linkedin.com/in/sergio-idarraga-aguirre-b8473a319/",
      label: "LinkedIn",
    },
  ],
};

function resolveIdentity(user: User | null): AsideIdentity {
  const information = user?.information;

  if (!user || !information) {
    return FALLBACK_IDENTITY;
  }

  const email = information.business_email ?? user.email;
  const links: AsideLink[] = [];

  if (information.github_url) {
    links.push({ icon: "github", href: information.github_url, label: "GitHub" });
  }
  if (information.gitlab_url) {
    links.push({ icon: "gitlab", href: information.gitlab_url, label: "GitLab" });
  }
  if (information.daily_dev_url) {
    links.push({
      icon: "dailydev",
      href: information.daily_dev_url,
      label: "daily.dev",
    });
  }
  if (information.linkedin_url) {
    links.push({
      icon: "linkedin",
      href: information.linkedin_url,
      label: "LinkedIn",
    });
  }
  if (email) {
    links.push({ icon: "email", href: `mailto:${email}`, label: "Email" });
  }

  return {
    name: information.full_name,
    image: information.image_url ?? meImg,
    links,
  };
}

interface AsideIdentityViewProps {
  status: UserStatus;
  user: User | null;
  title: string;
}

function AsideIdentityView({ status, user, title }: AsideIdentityViewProps) {
  if (status === "LOADING") {
    return (
      <>
        <div className={styles.skeletonPhoto} aria-hidden="true" />
        <div className={styles.skeletonName} aria-hidden="true" />
        <h3>{title}</h3>
      </>
    );
  }

  const identity = resolveIdentity(user);

  return (
    <>
      <img className={styles.photo} src={identity.image} alt="Me IMG" />
      <h1>{identity.name}</h1>
      <h3>{title}</h3>
      <div className={styles.iconsContainer}>
        {identity.links.map(({ icon, href, label }) => (
          <a
            key={icon}
            href={href}
            aria-label={label}
            target="_blank"
            rel="noreferrer"
          >
            <span
              className={styles.icon}
              style={{ maskImage: `url(/icons/${icon}.svg)` }}
              aria-hidden="true"
            />
          </a>
        ))}
      </div>
    </>
  );
}

export function StaticAside({
  language,
  handleLanguage,
  theme,
  handleTheme,
}: StaticAsideProps) {
  const text = staticAsideText[language];
  const { status, user } = useUser();
  const { authenticated, username } = useAuth();
  const navigate = useNavigate();

  const handleProfile = () => {
    navigate(authenticated ? "/profile" : "/login");
  };

  return (
    <aside
      className={styles.staticAside}
      aria-busy={status === "LOADING"}
    >
      <div>
        <AsideIdentityView status={status} user={user} title={text.title} />
        <ol className={styles.asideLinks}>
          <li>
            <Link to="/articles">{text.articlesUrl}</Link>
          </li>
          <li>
            <Link to="/portfolio">{text.portfolioUrl}</Link>
          </li>
          <li>
            <Link to="/privacy">{text.privacyUrl}</Link>
          </li>
        </ol>
        <button
          type="button"
          className={styles.loginButton}
          onClick={handleProfile}
        >
          {authenticated ? (username ?? text.loginUrl) : text.loginUrl}
        </button>
        <div className={styles.buttonController}>
          <select
            id="language"
            name="language"
            aria-label={text.languageLabel}
            value={language}
            onChange={handleLanguage}
          >
            <option value="ES">Español</option>
            <option value="EN">English</option>
          </select>
          <select
            id="colorscheme"
            name="colorscheme"
            value={theme}
            onChange={handleTheme}
          >
            <option value="">Light</option>
            <option value="CATPPUCCIN_LATTE">Latte</option>
            <option value="GRUVBOX_DARK">Dark</option>
            <option value="CATPPUCCIN_MOCHA">Mocha</option>
          </select>
        </div>
      </div>
    </aside>
  );
}
