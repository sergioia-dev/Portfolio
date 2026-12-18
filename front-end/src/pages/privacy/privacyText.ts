import type { Language } from "../../shared/types";

export interface PrivacyText {
  title: string;
  lastUpdated: string;
  intro: string;
  scopeHeading: string;
  scopeIntro: string;
  scopeItems: string[];
  scopeOutro: string;
  useHeading: string;
  useParagraph: string;
  sharingHeading: string;
  sharingParagraph: string;
  storageHeading: string;
  storageParagraph: string;
  retentionHeading: string;
  retentionIntro: string;
  revocationPrefix: string;
  revocationLinkLabel: string;
  googlePolicyHeading: string;
  googlePolicyIntro: string;
  googlePolicyLinkLabel: string;
  limitedUse: string;
  changesHeading: string;
  changesParagraph: string;
  contactHeading: string;
  contactIntro: string;
}

export const privacyText: Record<Language, PrivacyText> = {
  ES: {
    title: "Política de privacidad",
    lastUpdated: "Última actualización: 18 de diciembre de 2026",
    intro:
      "Esta política de privacidad describe cómo Sergio Idarraga Aguirre, desarrollador de la aplicación sergioia.dev, trata tu información.",
    scopeHeading: "1. Información a la que se accede mediante Google OAuth",
    scopeIntro:
      "Cuando inicias sesión en sergioia.dev con tu cuenta de Google, solicitamos únicamente los permisos básicos de perfil correspondientes a los alcances openid, email y profile. Accedemos a:",
    scopeItems: [
      "Tu nombre y foto de perfil.",
      "Tu dirección de correo electrónico.",
    ],
    scopeOutro:
      "No solicitamos ni accedemos a ningún otro dato de tu cuenta de Google.",
    useHeading: "2. Cómo se utiliza la información",
    useParagraph:
      "Utilizamos tu nombre, foto de perfil y correo electrónico únicamente para crear y mostrar tu cuenta, mostrar tu identidad en tu perfil y permitirte iniciar sesión en sergioia.dev. No utilizamos esta información con fines publicitarios ni para elaborar perfiles.",
    sharingHeading: "3. Compartir y transferir datos",
    sharingParagraph:
      "No vendemos ni alquilamos tu información personal. No la compartimos con terceros con fines de publicidad dirigida. Solo la compartimos cuando es necesario para operar el servicio (por ejemplo, con nuestro proveedor de alojamiento y base de datos) o cuando la ley lo exige.",
    storageHeading: "4. Almacenamiento y seguridad de los datos",
    storageParagraph:
      "Tu información se transmite mediante HTTPS y se almacena en una base de datos PostgreSQL con acceso restringido. Aplicamos medidas técnicas y organizativas razonables para protegerla contra el acceso no autorizado, la pérdida o el uso indebido.",
    retentionHeading: "5. Conservación, eliminación y revocación de acceso",
    retentionIntro:
      "Conservamos tu información mientras tu cuenta permanezca activa. Puedes solicitar en cualquier momento la eliminación de tu cuenta y de los datos asociados escribiendo a nuestro correo de contacto.",
    revocationPrefix:
      "También puedes revocar el acceso de sergioia.dev a tu cuenta de Google en",
    revocationLinkLabel: "la configuración de permisos de tu cuenta de Google",
    googlePolicyHeading:
      "6. Política de datos de usuario de los servicios de API de Google",
    googlePolicyIntro:
      "El acceso y el uso de la información recibida de las API de Google se rigen por la Política de datos de usuario de los servicios de API de Google:",
    googlePolicyLinkLabel:
      "Política de datos de usuario de los servicios de API de Google",
    limitedUse:
      "El uso y la transferencia a cualquier otra aplicación de información recibida de las API de Google por parte de sergioia.dev se ajustará a la Política de datos de usuario de los servicios de API de Google, incluidos los requisitos de uso limitado.",
    changesHeading: "7. Cambios",
    changesParagraph:
      "Podemos actualizar esta política ocasionalmente. Publicaremos cualquier cambio en esta página y actualizaremos la fecha de la última actualización.",
    contactHeading: "8. Contacto",
    contactIntro:
      "Si tienes preguntas sobre esta política o sobre tus datos, contáctanos en:",
  },
  EN: {
    title: "Privacy Policy",
    lastUpdated: "Last updated: December 18, 2026",
    intro:
      "This privacy policy describes how Sergio Idarraga Aguirre, developer of the sergioia.dev app, handles your information.",
    scopeHeading: "1. Information Accessed via Google OAuth",
    scopeIntro:
      "When you sign in to sergioia.dev with your Google account, we request only basic profile permissions corresponding to the openid, email, and profile scopes. We access:",
    scopeItems: ["Your name and profile picture.", "Your email address."],
    scopeOutro: "We do not request or access any other data from your Google account.",
    useHeading: "2. How Information Is Used",
    useParagraph:
      "We use your name, profile picture, and email address solely to create and display your account, show your identity on your profile, and allow you to sign in to sergioia.dev. We do not use this information for advertising or profiling.",
    sharingHeading: "3. Data Sharing and Transfer",
    sharingParagraph:
      "We do not sell or rent your personal information. We do not share it with third parties for targeted advertising. We share it only when necessary to operate the service (for example, with our hosting and database provider) or when required by law.",
    storageHeading: "4. Data Storage and Security",
    storageParagraph:
      "Your information is transmitted over HTTPS and stored in a PostgreSQL database with restricted access. We apply reasonable technical and organizational measures to protect it against unauthorized access, loss, or misuse.",
    retentionHeading: "5. Retention, Deletion, and Revoking Access",
    retentionIntro:
      "We retain your information while your account remains active. You can request deletion of your account and associated data at any time by writing to our contact email.",
    revocationPrefix:
      "You can also revoke sergioia.dev's access to your Google account in",
    revocationLinkLabel: "your Google account permissions settings",
    googlePolicyHeading:
      "6. Google API Services User Data Policy",
    googlePolicyIntro:
      "Access to and use of information received from Google APIs is governed by the Google API Services User Data Policy:",
    googlePolicyLinkLabel: "Google API Services User Data Policy",
    limitedUse:
      "sergioia.dev's use and transfer to any other app of information received from Google APIs will adhere to the Google API Services User Data Policy, including the Limited Use requirements.",
    changesHeading: "7. Changes",
    changesParagraph:
      "We may update this policy from time to time. We will post any changes on this page and update the last updated date.",
    contactHeading: "8. Contact",
    contactIntro:
      "If you have questions about this policy or your data, contact us at:",
  },
};
