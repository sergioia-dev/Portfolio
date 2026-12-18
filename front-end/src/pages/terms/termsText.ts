import type { Language } from "../../shared/types";

export interface TermsText {
  title: string;
  lastUpdated: string;
  intro: string;
  serviceHeading: string;
  serviceParagraph: string;
  accountsHeading: string;
  accountsIntro: string;
  accountsItems: string[];
  accountsPrivacyPrefix: string;
  accountsPrivacyLinkLabel: string;
  accountsPrivacyOutro: string;
  intellectualPropertyHeading: string;
  intellectualPropertyParagraph: string;
  acceptableUseHeading: string;
  acceptableUseIntro: string;
  acceptableUseItems: string[];
  thirdPartyLinksHeading: string;
  thirdPartyLinksParagraph: string;
  liabilityHeading: string;
  liabilityParagraph: string;
  terminationHeading: string;
  terminationParagraph: string;
  changesHeading: string;
  changesParagraph: string;
  governingLawHeading: string;
  governingLawParagraph: string;
  contactHeading: string;
  contactIntro: string;
  contactName: string;
  contactEmailLabel: string;
  contactWebsiteLabel: string;
}

export const termsText: Record<Language, TermsText> = {
  ES: {
    title: "Condiciones del Servicio",
    lastUpdated: "Última actualización: 18 de diciembre de 2026",
    intro:
      'Al acceder o utilizar sergioia.dev (el "Sitio" o la "Aplicación"), operado por Sergio Idarraga Aguirre, aceptas quedar sujeto a estas Condiciones del Servicio. Si no estás de acuerdo con alguna parte, por favor no utilices el Sitio.',
    serviceHeading: "1. Descripción del servicio",
    serviceParagraph:
      "sergioia.dev es un portafolio personal y plataforma de publicación de contenido técnico. Algunas funciones pueden requerir autenticación mediante Google OAuth 2.0.",
    accountsHeading: "2. Cuentas y autenticación",
    accountsIntro: "Al iniciar sesión con Google:",
    accountsItems: [
      "Declaras que la cuenta utilizada te pertenece y que tienes autorización para usarla.",
      "Eres responsable de toda actividad realizada desde tu sesión.",
      "Puedes revocar el acceso en cualquier momento desde la configuración de tu cuenta de Google.",
    ],
    accountsPrivacyPrefix: "Para conocer cómo tratamos tus datos, consulta nuestra",
    accountsPrivacyLinkLabel: "Política de Privacidad",
    accountsPrivacyOutro: ".",
    intellectualPropertyHeading: "3. Propiedad intelectual",
    intellectualPropertyParagraph:
      "Salvo que se indique lo contrario (por ejemplo, proyectos publicados bajo una licencia de código abierto específica en GitHub), todo el contenido original del Sitio —incluidos textos, artículos, diseño, logotipo e identidad visual— es propiedad de Sergio Idarraga Aguirre y está protegido por las leyes de derechos de autor.",
    acceptableUseHeading: "4. Uso aceptable",
    acceptableUseIntro: "Te comprometes a no:",
    acceptableUseItems: [
      "Utilizar el Sitio para fines ilegales o no autorizados.",
      "Intentar vulnerar la seguridad, acceder sin permiso a servidores, bases de datos o cuentas de otros usuarios.",
      "Realizar ataques de denegación de servicio, scraping abusivo o interferir con el funcionamiento normal de la Aplicación.",
      "Publicar o enviar contenido malicioso, engañoso o que infrinja derechos de terceros (en caso de que el Sitio habilite interacciones de usuario).",
    ],
    thirdPartyLinksHeading: "5. Enlaces a terceros",
    thirdPartyLinksParagraph:
      "El Sitio puede contener enlaces a plataformas externas (como GitHub, LinkedIn u otros recursos). No controlo ni soy responsable del contenido, disponibilidad o políticas de dichos sitios externos.",
    liabilityHeading: "6. Exención de garantías y limitación de responsabilidad",
    liabilityParagraph:
      'El Sitio se ofrece "tal cual" y "según disponibilidad", sin garantías de funcionamiento ininterrumpido o libre de errores. En la máxima medida permitida por la ley, Sergio Idarraga Aguirre no será responsable por daños indirectos, pérdida de datos o interrupciones derivadas del uso o imposibilidad de uso del Sitio.',
    terminationHeading: "7. Suspensión o terminación",
    terminationParagraph:
      "Me reservo el derecho de suspender o restringir el acceso a cualquier usuario o cuenta que incumpla estas condiciones o represente un riesgo para la seguridad o estabilidad del Sitio.",
    changesHeading: "8. Modificaciones",
    changesParagraph:
      'Estas condiciones pueden actualizarse ocasionalmente para reflejar cambios en la Aplicación o requisitos legales. La fecha de "Última actualización" indicará la versión vigente. El uso continuado del Sitio tras un cambio implica la aceptación de las nuevas condiciones.',
    governingLawHeading: "9. Ley aplicable",
    governingLawParagraph:
      "Estas Condiciones del Servicio se rigen e interpretan conforme a las leyes de la República de Colombia.",
    contactHeading: "10. Contacto",
    contactIntro: "Si tienes preguntas sobre estas condiciones, puedes contactarme en:",
    contactName: "Sergio Idarraga Aguirre",
    contactEmailLabel: "Correo:",
    contactWebsiteLabel: "Sitio web:",
  },
  EN: {
    title: "Terms of Service",
    lastUpdated: "Last updated: December 18, 2026",
    intro:
      'By accessing or using sergioia.dev (the "Site" or the "Application"), operated by Sergio Idarraga Aguirre, you agree to be bound by these Terms of Service. If you do not agree with any part, please do not use the Site.',
    serviceHeading: "1. Description of the Service",
    serviceParagraph:
      "sergioia.dev is a personal portfolio and technical content publishing platform. Some features may require authentication via Google OAuth 2.0.",
    accountsHeading: "2. Accounts and Authentication",
    accountsIntro: "When signing in with Google:",
    accountsItems: [
      "You declare that the account you are using belongs to you and that you are authorized to use it.",
      "You are responsible for all activity carried out from your session.",
      "You can revoke access at any time from your Google account settings.",
    ],
    accountsPrivacyPrefix: "To learn how we handle your data, see our",
    accountsPrivacyLinkLabel: "Privacy Policy",
    accountsPrivacyOutro: ".",
    intellectualPropertyHeading: "3. Intellectual Property",
    intellectualPropertyParagraph:
      "Unless otherwise stated (for example, projects published under a specific open-source license on GitHub), all original content on the Site —including texts, articles, design, logo, and visual identity— belongs to Sergio Idarraga Aguirre and is protected by copyright law.",
    acceptableUseHeading: "4. Acceptable Use",
    acceptableUseIntro: "You agree not to:",
    acceptableUseItems: [
      "Use the Site for illegal or unauthorized purposes.",
      "Attempt to compromise security, or access servers, databases, or other users' accounts without permission.",
      "Carry out denial-of-service attacks, abusive scraping, or interfere with the normal operation of the Application.",
      "Post or submit malicious or misleading content, or content that infringes third-party rights (in the event the Site enables user interactions).",
    ],
    thirdPartyLinksHeading: "5. Third-Party Links",
    thirdPartyLinksParagraph:
      "The Site may contain links to external platforms (such as GitHub, LinkedIn, or other resources). I do not control and am not responsible for the content, availability, or policies of those external sites.",
    liabilityHeading: "6. Disclaimer of Warranties and Limitation of Liability",
    liabilityParagraph:
      'The Site is provided "as is" and "as available", without guarantees of uninterrupted or error-free operation. To the maximum extent permitted by law, Sergio Idarraga Aguirre will not be liable for indirect damages, data loss, or interruptions arising from the use or inability to use the Site.',
    terminationHeading: "7. Suspension or Termination",
    terminationParagraph:
      "I reserve the right to suspend or restrict access to any user or account that breaches these terms or poses a risk to the security or stability of the Site.",
    changesHeading: "8. Changes",
    changesParagraph:
      'These terms may be updated from time to time to reflect changes in the Application or legal requirements. The "Last updated" date will indicate the current version. Continued use of the Site after a change implies acceptance of the new terms.',
    governingLawHeading: "9. Governing Law",
    governingLawParagraph:
      "These Terms of Service are governed by and construed in accordance with the laws of the Republic of Colombia.",
    contactHeading: "10. Contact",
    contactIntro: "If you have questions about these terms, you can contact me at:",
    contactName: "Sergio Idarraga Aguirre",
    contactEmailLabel: "Email:",
    contactWebsiteLabel: "Website:",
  },
};
