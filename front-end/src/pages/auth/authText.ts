import type { Language } from "../../shared/types";

export interface AuthText {
  loginTitle: string;
  registerTitle: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  login: string;
  register: string;
  submitting: string;
  noAccount: string;
  haveAccount: string;
  passwordsDoNotMatch: string;
}

export const authText: Record<Language, AuthText> = {
  ES: {
    loginTitle: "Iniciar sesión",
    registerTitle: "Crear cuenta",
    username: "Usuario",
    email: "Correo",
    password: "Contraseña",
    confirmPassword: "Confirmar contraseña",
    login: "Entrar",
    register: "Registrarme",
    submitting: "Enviando...",
    noAccount: "¿No tienes cuenta?",
    haveAccount: "¿Ya tienes cuenta?",
    passwordsDoNotMatch: "Las contraseñas no coinciden.",
  },
  EN: {
    loginTitle: "Log in",
    registerTitle: "Create account",
    username: "Username",
    email: "Email",
    password: "Password",
    confirmPassword: "Confirm password",
    login: "Log in",
    register: "Sign up",
    submitting: "Sending...",
    noAccount: "Don't have an account?",
    haveAccount: "Already have an account?",
    passwordsDoNotMatch: "Passwords do not match.",
  },
};
