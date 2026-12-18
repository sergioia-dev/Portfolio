import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../shared/auth/authContext";
import { PageLayout } from "../../shared/components/PageLayout/PageLayout";
import type { PageLayoutProps } from "../../shared/components/PageLayout/PageLayout";
import { API_URL } from "../../shared/environment";
import { authText } from "./authText";
import styles from "./Auth.module.css";

export function Login({
  language,
  handleLanguage,
  theme,
  handleTheme,
}: PageLayoutProps) {
  const text = authText[language];
  const { authenticated, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const oauthError = searchParams.get("error") === "oauth";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [providers, setProviders] = useState({ github: false, google: false });

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/auth/providers`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { github?: boolean; google?: boolean } | null) => {
        if (active) {
          setProviders({ github: data?.github === true, google: data?.google === true });
        }
      })
      .catch((fetchError) => {
        console.error("!!! Error fetching auth providers :\n", fetchError);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setPending(true);

    const result = await login(email, password);
    setPending(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    navigate("/");
  };

  if (authenticated) return <Navigate to="/" replace />;

  return (
    <PageLayout
      language={language}
      handleLanguage={handleLanguage}
      theme={theme}
      handleTheme={handleTheme}
    >
      <div className={styles.auth}>
        <form
          className={styles.form}
          onSubmit={handleSubmit}
          aria-labelledby="login-title"
        >
          <h2 id="login-title">{text.loginTitle}</h2>
          <div className={styles.field}>
            <label htmlFor="login-email">{text.email}</label>
            <input
              id="login-email"
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="login-password">{text.password}</label>
            <input
              id="login-password"
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
          {(error || oauthError) && (
            <p className={styles.error} role="alert">
              {error || text.oauthError}
            </p>
          )}
          <button className={styles.submit} type="submit" disabled={pending}>
            {pending ? text.submitting : text.login}
          </button>
          {(providers.github || providers.google) && (
            <div className={styles.providers}>
              {providers.github && (
                <button
                  className={styles.providerButton}
                  type="button"
                  aria-label={text.github}
                  onClick={() => {
                    window.location.href = `${API_URL}/auth/github`;
                  }}
                >
                  <span
                    className={styles.providerIcon}
                    style={{ maskImage: "url(/icons/github.svg)" }}
                    aria-hidden="true"
                  />
                </button>
              )}
              {providers.google && (
                <button
                  className={styles.providerButton}
                  type="button"
                  aria-label={text.google}
                  onClick={() => {
                    window.location.href = `${API_URL}/auth/google`;
                  }}
                >
                  <span
                    className={styles.providerIcon}
                    style={{ maskImage: "url(/icons/google.svg)" }}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>
          )}
          <p className={styles.switch}>
            {text.noAccount}
            <Link to="/register">{text.register}</Link>
          </p>
        </form>
      </div>
    </PageLayout>
  );
}
