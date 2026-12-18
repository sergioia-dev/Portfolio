import type { Language } from "../../types";

export interface StaticAsideText {
  title: string;
  articlesUrl: string;
  portfolioUrl: string;
  privacyUrl: string;
  termsUrl: string;
  contactUrl: string;
  loginUrl: string;
  languageLabel: string;
}

export const staticAsideText: Record<Language, StaticAsideText> = {
  ES: {
    title: "Desarrollador Full Stack",
    portfolioUrl: "Portafolio",
    privacyUrl: "Privacidad",
    termsUrl: "Términos",
    contactUrl: "Contacto",
    articlesUrl: "Mis artículos",
    loginUrl: "Ingresar",
    languageLabel: "Idioma",
  },
  EN: {
    title: "Full Stack Developer",
    portfolioUrl: "Portfolio",
    privacyUrl: "Privacy",
    termsUrl: "Terms",
    contactUrl: "Contact",
    articlesUrl: "My articles",
    loginUrl: "Login",
    languageLabel: "Language",
  },
};
