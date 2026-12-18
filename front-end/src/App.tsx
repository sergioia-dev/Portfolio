import { useEffect } from "react";
import type { ChangeEventHandler } from "react";
import { Route, Routes } from "react-router-dom";
import { Portfolio } from "./pages/Portfolio";
import { Article } from "./pages/articles/Article";
import { Articles } from "./pages/articles/Articles";
import { Login } from "./pages/auth/Login";
import { Register } from "./pages/auth/Register";
import { Privacy } from "./pages/privacy/Privacy";
import { Profile } from "./pages/profile/Profile";
import { Terms } from "./pages/terms/Terms";
import { AuthProvider } from "./shared/auth/AuthProvider";
import { useStorageState } from "./shared/hooks/useStorageState";
import type { Language, Theme } from "./shared/types";

function App() {
  const userLanguage = navigator.language.substring(0, 2).toUpperCase();

  const [language, setLanguage] = useStorageState<Language>(
    "language",
    userLanguage === "EN" ? "EN" : "ES",
  );
  const [theme, setTheme] = useStorageState<Theme>(
    "theme",
    window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "GRUVBOX_DARK"
      : "",
  );

  const handleLanguage: ChangeEventHandler<HTMLSelectElement> = (event) => {
    setLanguage(event.target.value as Language);
  };

  const handleTheme: ChangeEventHandler<HTMLSelectElement> = (event) => {
    setTheme(event.target.value as Theme);
  };

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("CATPPUCCIN_LATTE", "GRUVBOX_DARK", "CATPPUCCIN_MOCHA");
    if (theme) {
      root.classList.add(theme);
    }
  }, [theme]);

  return (
    <AuthProvider language={language}>
      <Routes>
        <Route
          path="/"
          element={
            <Portfolio
              language={language}
              handleLanguage={handleLanguage}
              theme={theme}
              handleTheme={handleTheme}
            />
          }
        />
        <Route
          path="/portfolio"
          element={
            <Portfolio
              language={language}
              handleLanguage={handleLanguage}
              theme={theme}
              handleTheme={handleTheme}
            />
          }
        />
        <Route
          path="/articles"
          element={
            <Articles
              language={language}
              handleLanguage={handleLanguage}
              theme={theme}
              handleTheme={handleTheme}
            />
          }
        />
        <Route
          path="/articles/:id"
          element={
            <Article
              language={language}
              handleLanguage={handleLanguage}
              theme={theme}
              handleTheme={handleTheme}
            />
          }
        />
        <Route
          path="/login"
          element={
            <Login
              language={language}
              handleLanguage={handleLanguage}
              theme={theme}
              handleTheme={handleTheme}
            />
          }
        />
        <Route
          path="/profile"
          element={
            <Profile
              language={language}
              handleLanguage={handleLanguage}
              theme={theme}
              handleTheme={handleTheme}
            />
          }
        />
        <Route
          path="/privacy"
          element={
            <Privacy
              language={language}
              handleLanguage={handleLanguage}
              theme={theme}
              handleTheme={handleTheme}
            />
          }
        />
        <Route
          path="/terms"
          element={
            <Terms
              language={language}
              handleLanguage={handleLanguage}
              theme={theme}
              handleTheme={handleTheme}
            />
          }
        />
        <Route
          path="/register"
          element={
            <Register
              language={language}
              handleLanguage={handleLanguage}
              theme={theme}
              handleTheme={handleTheme}
            />
          }
        />
      </Routes>
    </AuthProvider>
  );
}

export default App;
