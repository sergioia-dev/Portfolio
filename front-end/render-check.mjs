import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";

const server = await createServer({
  configFile: "./vite.config.ts",
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});

const { Portfolio } = await server.ssrLoadModule("/src/pages/Portfolio.tsx");
const { portfolioText } = await server.ssrLoadModule(
  "/src/pages/portfolioText.ts",
);
const { Login } = await server.ssrLoadModule("/src/pages/auth/Login.tsx");
const { Register } = await server.ssrLoadModule("/src/pages/auth/Register.tsx");
const { Profile } = await server.ssrLoadModule("/src/pages/profile/Profile.tsx");
const { PageLayout } = await server.ssrLoadModule(
  "/src/shared/components/PageLayout/PageLayout.tsx",
);
const { Markdown } = await server.ssrLoadModule(
  "/src/shared/components/Markdown/Markdown.tsx",
);

const render = (Page, language, theme, path) =>
  renderToStaticMarkup(
    createElement(
      MemoryRouter,
      { initialEntries: [path] },
      createElement(Page, {
        language,
        theme,
        handleLanguage: () => {},
        handleTheme: () => {},
      }),
    ),
  );

const es = render(Portfolio, "ES", "GRUVBOX_DARK", "/");
const en = render(Portfolio, "EN", "", "/");
const esLogin = render(Login, "ES", "", "/login");
const enLogin = render(Login, "EN", "", "/login");
const esRegister = render(Register, "ES", "", "/register");
const esProfile = render(Profile, "ES", "", "/profile");
const esSingle = renderToStaticMarkup(
  createElement(
    PageLayout,
    {
      language: "ES",
      theme: "GRUVBOX_DARK",
      handleLanguage: () => {},
      handleTheme: () => {},
      showAside: false,
    },
    createElement("p", null, "single"),
  ),
);
const markdown = renderToStaticMarkup(
  createElement(Markdown, {
    source:
      "| A | B |\n| - | - |\n| 1 | 2 |\n\n<script>alert(1)</script>",
  }),
);

const checks = {
  aside: es.includes("<aside"),
  gridClass: es.match(/<article class="([^"]*)"/)[1].includes("GRUVBOX_DARK"),
  themeEmpty: !en.match(/<article class="([^"]*)"/)[1].includes("GRUVBOX_DARK"),
  asideBusy: es.includes('aria-busy="true"'),
  skeleton: es.includes("skeletonPhoto") && es.includes("skeletonName"),
  esTitle: es.includes("Desarrollador Full Stack"),
  enTitle: en.includes("Full Stack Developer"),
  esNav: es.includes("Portafolio") && es.includes("Ingresar"),
  enNav: en.includes("Portfolio") && en.includes("Login"),
  esLang: es.includes('<select id="language"') && es.includes('aria-label="Idioma"'),
  enLang: en.includes('<select id="language"') && en.includes('aria-label="Language"'),
  select: es.includes('<select id="colorscheme"') && es.includes("CATPPUCCIN_MOCHA"),
  selectValue: es.includes('value="GRUVBOX_DARK"'),
  section: es.includes("<section"),
  heroGreeting: es.includes("Bienvenido a mi Portafolio"),
  heroQuestion: es.includes("¿Qué vamos a construir hoy?"),
  heroIntro: es.includes("sistemas operativos") && es.includes("Nix"),
  heroCta: es.includes("Ver mis Proyectos"),
  heroEn: en.includes("Welcome to my Portfolio") && en.includes("See my Projects"),
  skillsText:
    portfolioText.ES.skills === "Mis Habilidades" &&
    portfolioText.EN.skills === "My Skills",
  loginAside: esLogin.includes("<aside"),
  loginFields:
    esLogin.includes('id="login-email"') &&
    esLogin.includes('id="login-password"'),
  loginTitle: esLogin.includes("Iniciar sesión") && enLogin.includes("Log in"),
  loginSwitch: esLogin.includes('href="/register"'),
  registerAside: esRegister.includes("<aside"),
  registerFields:
    esRegister.includes('id="register-username"') &&
    esRegister.includes('id="register-email"') &&
    esRegister.includes('id="register-password"') &&
    esRegister.includes('id="register-confirm"'),
  registerTitle: esRegister.includes("Crear cuenta"),
  registerSwitch: esRegister.includes('href="/login"'),
  profileGuard: !esProfile.includes('id="profile-title"'),
  singlePage: esSingle.includes("singlePage") && !esSingle.includes("<aside"),
  singlePageTheme: esSingle
    .match(/<article class="([^"]*)"/)[1]
    .includes("GRUVBOX_DARK"),
  markdownTable: markdown.includes("<table>") && markdown.includes("<td>1</td>"),
  markdownEscaped:
    markdown.includes("&lt;script&gt;") && !markdown.includes("<script>"),
};

console.log(checks);
const failed = Object.entries(checks).filter(([, ok]) => !ok);
await server.close();
if (failed.length) {
  console.error("FAILED:", failed.map(([k]) => k).join(", "));
  process.exit(1);
}
console.log("all render checks passed");
