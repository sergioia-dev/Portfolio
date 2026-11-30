import type { Language } from "../shared/types";

export interface PortfolioText {
  greeting: string;
  question: string;
  intro: string;
  projectsCta: string;
  contactCta: string;
  skills: string;
  experiences: string;
  experiencePresent: string;
  experienceVisit: string;
  projects: string;
  contributions: string;
  contributionProject: string;
  contributionPullRequest: string;
  contributionPrevious: string;
  contributionNext: string;
  projectRepository: string;
  projectVisit: string;
  projectPrevious: string;
  projectNext: string;
  certifications: string;
  certificationOpen: string;
  suggestedArticles: string;
  readArticle: string;
}

export const portfolioText: Record<Language, PortfolioText> = {
  ES: {
    greeting: "Bienvenido a mi Portafolio",
    question: "¿Qué vamos a construir hoy?",
    intro:
      "Soy un Desarrollador de Software apasionado por la intersección entre el desarrollo de aplicaciones y los fundamentos de los sistemas operativos. Esta dualidad me permite crear software no solo funcional, sino también eficiente y consciente del sistema en el que se ejecuta. Aplico este mismo rigor para implementar arquitecturas limpias y código reproducible, explorando actualmente Nix para llevar estos conceptos al siguiente nivel. Con un dominio intermedio de Linux, busco retos donde pueda potenciar mis habilidades a un siguiente nivel.",
    projectsCta: "Ver mis Proyectos",
    contactCta: "Contacto",
    skills: "Mis Habilidades",
    experiences: "Mis Experiencias",
    experiencePresent: "Actualidad",
    experienceVisit: "Visitar sitio",
    projects: "Mis Proyectos",
    contributions: "Mis Contribuciones",
    contributionProject: "Ver proyecto",
    contributionPullRequest: "Ver pull request",
    contributionPrevious: "Contribución anterior",
    contributionNext: "Contribución siguiente",
    projectRepository: "Ver repositorio",
    projectVisit: "Ver sitio web",
    projectPrevious: "Proyecto anterior",
    projectNext: "Proyecto siguiente",
    certifications: "Mi Educacion y Certificationes",
    certificationOpen: "Ver documento",
    suggestedArticles: "Artículos Recomendados",
    readArticle: "Leer Artículo",
  },
  EN: {
    greeting: "Welcome to my Portfolio",
    question: "What are we building today?",
    intro:
      "I am a Software Developer passionate about the intersection between application development and operating system fundamentals. That duality lets me build software that is not only functional but also efficient and aware of the system it runs on. I apply the same rigor to clean architectures and reproducible code, currently exploring Nix to take these ideas to the next level. With an intermediate command of Linux, I look for challenges where I can push my skills further.",
    projectsCta: "See my Projects",
    contactCta: "Contact",
    skills: "My Skills",
    experiences: "My Experience",
    experiencePresent: "Present",
    experienceVisit: "Visit site",
    projects: "My Projects",
    contributions: "My Contributions",
    contributionProject: "View project",
    contributionPullRequest: "View pull request",
    contributionPrevious: "Previous contribution",
    contributionNext: "Next contribution",
    projectRepository: "View repository",
    projectVisit: "View website",
    projectPrevious: "Previous project",
    projectNext: "Next project",
    certifications: "My Education & Certifications ",
    certificationOpen: "View document",
    suggestedArticles: "Suggested Articles",
    readArticle: "Read Article",
  },
};
