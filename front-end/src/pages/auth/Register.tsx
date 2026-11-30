import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../shared/auth/authContext";
import { PageLayout } from "../../shared/components/PageLayout/PageLayout";
import type { PageLayoutProps } from "../../shared/components/PageLayout/PageLayout";
import { authText } from "./authText";
import styles from "./Auth.module.css";

export function Register({
  language,
  handleLanguage,
  theme,
  handleTheme,
}: PageLayoutProps) {
  const text = authText[language];
  const { authenticated, register, login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const passwordsDoNotMatch = password !== confirmPassword && confirmPassword !== "";
  const message = passwordsDoNotMatch ? text.passwordsDoNotMatch : error;

  const handleConfirmChange = (event: ChangeEvent<HTMLInputElement>) => {
    setConfirmPassword(event.target.value);
    if (event.target.value === password) setError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (passwordsDoNotMatch) return;

    setError("");
    setPending(true);

    const registered = await register(username, email, password);
    const signedIn = registered.ok ? await login(email, password) : registered;
    setPending(false);

    if (!signedIn.ok) {
      setError(signedIn.message);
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
          aria-labelledby="register-title"
        >
          <h2 id="register-title">{text.registerTitle}</h2>
          <div className={styles.field}>
            <label htmlFor="register-username">{text.username}</label>
            <input
              id="register-username"
              type="text"
              name="username"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              pattern="[A-Za-z0-9]+(-[A-Za-z0-9]+)*"
              maxLength={39}
              required
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="register-email">{text.email}</label>
            <input
              id="register-email"
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={320}
              required
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="register-password">{text.password}</label>
            <input
              id="register-password"
              type="password"
              name="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="register-confirm">{text.confirmPassword}</label>
            <input
              id="register-confirm"
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={handleConfirmChange}
              aria-invalid={passwordsDoNotMatch}
              aria-describedby={message ? "register-error" : undefined}
              onInvalid={(event) => event.preventDefault()}
              required
            />
          </div>
          {message && (
            <p className={styles.error} id="register-error" role="alert">
              {message}
            </p>
          )}
          <button className={styles.submit} type="submit" disabled={pending}>
            {pending ? text.submitting : text.register}
          </button>
          <p className={styles.switch}>
            {text.haveAccount}
            <Link to="/login">{text.login}</Link>
          </p>
        </form>
      </div>
    </PageLayout>
  );
}
