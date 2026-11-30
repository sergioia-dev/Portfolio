export type Language = "EN" | "ES";

export type Theme =
  | ""
  | "CATPPUCCIN_LATTE"
  | "GRUVBOX_DARK"
  | "CATPPUCCIN_MOCHA";

export interface UserInformation {
  image_url: string | null;
  full_name: string;
  phone: string | null;
  country: string | null;
  github_url: string | null;
  gitlab_url: string | null;
  linkedin_url: string | null;
  daily_dev_url: string | null;
  business_email: string | null;
}

export interface User {
  id: string;
  username: string;
  email: string | null;
  provider: string;
  role: string;
  information: UserInformation | null;
}

export interface Tag {
  id: string;
  name: string;
  filterable: boolean;
  docs_url: string | null;
  image_url: string | null;
  order: number;
}

export interface ExperienceTranslation {
  language: Language;
  title: string;
  description: string;
}

export interface Experience {
  id: string;
  website_url: string | null;
  start_date: string;
  end_date: string | null;
  image_url: string | null;
  order: number;
  tags: { id: string; name: string }[];
  translation: ExperienceTranslation;
}
