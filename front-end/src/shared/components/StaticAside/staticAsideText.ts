import type { Language } from "../../types";

export interface StaticAsideText {
  title: string;
  articlesUrl: string;
  portfolioUrl: string;
  privacyUrl: string;
  loginUrl: string;
  languageLabel: string;
}

export const staticAsideText: Record<Language, StaticAsideText> = {
  ES: {
    title: "Desarrollador Full Stack",
    portfolioUrl: "Portafolio",
    privacyUrl: "Privacidad",
    articlesUrl: "Mis artículos",
    loginUrl: "Ingresar",
    languageLabel: "Idioma",
  },
  EN: {
    title: "Full Stack Developer",
    portfolioUrl: "Portfolio",
    privacyUrl: "Privacy",
    articlesUrl: "My articles",
    loginUrl: "Login",
    languageLabel: "Language",
  },
};
