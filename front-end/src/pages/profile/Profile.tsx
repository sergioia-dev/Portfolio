import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../shared/auth/authContext";
import { PageLayout } from "../../shared/components/PageLayout/PageLayout";
import { AdministrationTab } from "./AdministrationTab";
import { administrationText } from "./administrationText";
import type { PageLayoutProps } from "../../shared/components/PageLayout/PageLayout";
import { fetchProfile, updateProfile } from "../../shared/profile/profileApi";

const Markdown = lazy(() =>
  import("../../shared/components/Markdown/Markdown").then((module) => ({
    default: module.Markdown,
  })),
);
import {
  createTag,
  deleteTag,
  reorderTags,
  updateTag,
} from "../../shared/profile/tagsApi";
import {
  createExperience,
  deleteExperience,
  fetchExperience,
  fetchExperiences,
  updateExperience,
} from "../../shared/profile/experiencesApi";
import {
  createProject,
  deleteProject,
  fetchProject,
  fetchProjects,
  reorderProjects,
  updateProject,
} from "../../shared/profile/projectsApi";
import type { Project } from "../../shared/profile/projectsApi";
import {
  createContribution,
  deleteContribution,
  fetchContribution,
  fetchContributions,
  updateContribution,
} from "../../shared/profile/contributionsApi";
import type { Contribution } from "../../shared/profile/contributionsApi";
import {
  createArticle,
  deleteArticle,
  fetchArticle,
  fetchArticles,
  updateArticle,
} from "../../shared/profile/articlesApi";
import type { Article } from "../../shared/profile/articlesApi";
import {
  createCertification,
  deleteCertification,
  fetchCertification,
  fetchCertifications,
  updateCertification,
} from "../../shared/profile/certificationsApi";
import type { Certification } from "../../shared/profile/certificationsApi";
import { useOwnerTags } from "../../shared/hooks/useTags";
import type { Experience, Language, Tag, User } from "../../shared/types";
import { profileText } from "./profileText";
import type { ProfileFieldName } from "./profileText";
import styles from "./Profile.module.css";

type ProfileValues = Record<ProfileFieldName, string>;
const LANGUAGES: Language[] = ["ES", "EN"];
type ArticleFormValues = Record<
  Language,
  { title: string; description: string; body: string }
>;
const emptyArticleValues = (): ArticleFormValues => ({
  ES: { title: "", description: "", body: "" },
  EN: { title: "", description: "", body: "" },
});
type CertificationFormValues = Record<
  Language,
  { title: string; description: string }
>;
const emptyCertificationValues = (): CertificationFormValues => ({
  ES: { title: "", description: "" },
  EN: { title: "", description: "" },
});

type Tab =
  | "info"
  | "skills"
  | "experiences"
  | "projects"
  | "contributions"
  | "certifications"
  | "articles"
  | "administration";

const FIELDS: {
  name: ProfileFieldName;
  type: string;
  autoComplete?: string;
  readOnly?: boolean;
}[] = [
  { name: "username", type: "text", autoComplete: "username", readOnly: true },
  { name: "email", type: "email", autoComplete: "email", readOnly: true },
  { name: "password", type: "password", autoComplete: "new-password" },
  { name: "full_name", type: "text", autoComplete: "name" },
  { name: "phone", type: "tel", autoComplete: "tel" },
  { name: "country", type: "text", autoComplete: "country-name" },
  { name: "github_url", type: "url" },
  { name: "gitlab_url", type: "url" },
  { name: "linkedin_url", type: "url" },
  { name: "daily_dev_url", type: "url" },
  { name: "business_email", type: "email" },
];

const toValues = (user: User): ProfileValues => ({
  username: user.username ? String(user.username) : "",
  email: user.email ?? "",
  password: "",
  full_name: user.information?.full_name ?? "",
  phone: user.information?.phone ?? "",
  country: user.information?.country ?? "",
  github_url: user.information?.github_url ?? "",
  gitlab_url: user.information?.gitlab_url ?? "",
  linkedin_url: user.information?.linkedin_url ?? "",
  daily_dev_url: user.information?.daily_dev_url ?? "",
  business_email: user.information?.business_email ?? "",
});

const changedFields = (values: ProfileValues, saved: ProfileValues) =>
  (Object.keys(values) as ProfileFieldName[]).filter(
    (name) => name !== "password" && values[name] !== saved[name],
  );

export function Profile({
  language,
  handleLanguage,
  theme,
  handleTheme,
}: PageLayoutProps) {
  const text = profileText[language];
  const navigate = useNavigate();
  const {
    authenticated,
    logout,
    deleteAccount: deleteSession,
    refreshIdentity,
    can,
  } = useAuth();

  const [status, setStatus] = useState<"LOADING" | "READY" | "FAILURE">(
    "LOADING",
  );
  const [user, setUser] = useState<User | null>(null);
  const [values, setValues] = useState<ProfileValues | null>(null);
  const [saved, setSaved] = useState<ProfileValues | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [pending, setPending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const canCreate = can("PORTFOLIO_CREATE");
  const canUpdate = can("PORTFOLIO_UPDATE");
  const canDelete = can("PORTFOLIO_DELETE");
  const showSkills = canCreate || canUpdate || canDelete;
  const canCreateArticle = can("ARTICLE_CREATE");
  const canUpdateArticle = can("ARTICLE_UPDATE");
  const canDeleteArticle = can("ARTICLE_DELETE");
  const showArticles = canCreateArticle || canUpdateArticle || canDeleteArticle;
  const showAdministration = can("ADMINISTRATOR");
  const [tab, setTab] = useState<Tab>("info");
  const [slide, setSlide] = useState<"next" | "prev">("next");
  const availableTabs: Tab[] = ["info"];
  if (showSkills) {
    availableTabs.push(
      "skills",
      "experiences",
      "projects",
      "contributions",
      "certifications",
    );
  }
  if (showArticles) availableTabs.push("articles");
  if (showAdministration) availableTabs.push("administration");
  const activeTab = availableTabs.includes(tab) ? tab : "info";
  const tabsRef = useRef<HTMLElement>(null);
  const [tabsScroll, setTabsScroll] = useState({ prev: false, next: false });
  const scrollTabs = (direction: -1 | 1) => {
    const element = tabsRef.current;
    if (!element) return;
    element.scrollBy({
      left: direction * element.clientWidth * 0.8,
      behavior: "smooth",
    });
  };
  useEffect(() => {
    const element = tabsRef.current;
    if (!element) return;
    const measure = () =>
      setTabsScroll({
        prev: element.scrollLeft > 0,
        next:
          element.scrollLeft + element.clientWidth < element.scrollWidth - 1,
      });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [status, language, showSkills, showArticles, showAdministration]);
  const switchTab = (next: Tab) => {
    if (next === activeTab) return;
    setSlide(
      availableTabs.indexOf(next) > availableTabs.indexOf(activeTab)
        ? "next"
        : "prev",
    );
    setTab(next);
  };
  const { tags, reload } = useOwnerTags("?limit=100");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [editor, setEditor] = useState<{ tag: Tag | null } | null>(null);
  const [editorAsTag, setEditorAsTag] = useState(false);
  const [skillName, setSkillName] = useState("");
  const [skillOrder, setSkillOrder] = useState(1);
  const [skillDocs, setSkillDocs] = useState("");
  const [skillFilterable, setSkillFilterable] = useState(true);
  const [skillFile, setSkillFile] = useState<File | null>(null);
  const [skillRemoveImage, setSkillRemoveImage] = useState(false);
  const [skillPending, setSkillPending] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [skillError, setSkillError] = useState<string | null>(null);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [experiencesStatus, setExperiencesStatus] = useState<
    "IDLE" | "LOADING" | "READY"
  >("IDLE");
  const [experiencesReload, setExperiencesReload] = useState(0);
  const experienceDialogRef = useRef<HTMLDialogElement>(null);
  const [experienceEditor, setExperienceEditor] = useState<{
    id: string | null;
  } | null>(null);
  const [experienceWebsite, setExperienceWebsite] = useState("");
  const [experienceStart, setExperienceStart] = useState("");
  const [experienceEnd, setExperienceEnd] = useState("");
  const [experienceOrder, setExperienceOrder] = useState<number | null>(null);
  const [experienceFile, setExperienceFile] = useState<File | null>(null);
  const [experienceRemoveImage, setExperienceRemoveImage] = useState(false);
  const [experienceTagIds, setExperienceTagIds] = useState<string[]>([]);
  const [experienceTitles, setExperienceTitles] = useState<
    Record<Language, string>
  >({ ES: "", EN: "" });
  const [experienceDescriptions, setExperienceDescriptions] = useState<
    Record<Language, string>
  >({ ES: "", EN: "" });
  const [experiencePending, setExperiencePending] = useState(false);
  const [experienceError, setExperienceError] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsStatus, setProjectsStatus] = useState<
    "IDLE" | "LOADING" | "READY"
  >("IDLE");
  const [projectsReload, setProjectsReload] = useState(0);
  const [reorderingProjects, setReorderingProjects] = useState(false);
  const projectDialogRef = useRef<HTMLDialogElement>(null);
  const [projectEditor, setProjectEditor] = useState<{
    id: string | null;
  } | null>(null);
  const [projectRepository, setProjectRepository] = useState("");
  const [projectWebsite, setProjectWebsite] = useState("");
  const [projectTagIds, setProjectTagIds] = useState<string[]>([]);
  const [projectTitles, setProjectTitles] = useState<Record<Language, string>>({
    ES: "",
    EN: "",
  });
  const [projectDescriptions, setProjectDescriptions] = useState<
    Record<Language, string>
  >({ ES: "", EN: "" });
  const [projectPending, setProjectPending] = useState(false);
  const [projectError, setProjectError] = useState<string | null>(null);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [contributionsStatus, setContributionsStatus] = useState<
    "IDLE" | "LOADING" | "READY"
  >("IDLE");
  const [contributionsReload, setContributionsReload] = useState(0);
  const contributionDialogRef = useRef<HTMLDialogElement>(null);
  const [contributionEditor, setContributionEditor] = useState<{
    id: string | null;
  } | null>(null);
  const [contributionProject, setContributionProject] = useState("");
  const [contributionPullRequest, setContributionPullRequest] = useState("");
  const [contributionTitles, setContributionTitles] = useState<
    Record<Language, string>
  >({ ES: "", EN: "" });
  const [contributionDescriptions, setContributionDescriptions] = useState<
    Record<Language, string>
  >({ ES: "", EN: "" });
  const [contributionPending, setContributionPending] = useState(false);
  const [contributionError, setContributionError] = useState<string | null>(
    null,
  );
  const [articles, setArticles] = useState<Article[]>([]);
  const [articlesStatus, setArticlesStatus] = useState<
    "IDLE" | "LOADING" | "READY"
  >("IDLE");
  const [articlesReload, setArticlesReload] = useState(0);
  const articleDialogRef = useRef<HTMLDialogElement>(null);
  const [articleEditor, setArticleEditor] = useState<{
    id: string | null;
    values: ArticleFormValues;
  } | null>(null);
  const [articleFile, setArticleFile] = useState<File | null>(null);
  const [articleFileUrl, setArticleFileUrl] = useState<string | null>(null);
  const [articleImage, setArticleImage] = useState<string | null>(null);
  const [articleTagIds, setArticleTagIds] = useState<string[]>([]);
  const [articleParentId, setArticleParentId] = useState<string | null>(null);
  const [savingArticle, setSavingArticle] = useState(false);
  const [articleError, setArticleError] = useState<string | null>(null);

  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [certificationsStatus, setCertificationsStatus] = useState<
    "IDLE" | "LOADING" | "READY"
  >("IDLE");
  const [certificationsReload, setCertificationsReload] = useState(0);
  const certificationDialogRef = useRef<HTMLDialogElement>(null);
  const [certificationEditor, setCertificationEditor] = useState<{
    id: string | null;
    values: CertificationFormValues;
    documentUrl: string | null;
  } | null>(null);
  const [certificationFile, setCertificationFile] = useState<File | null>(null);
  const [savingCertification, setSavingCertification] = useState(false);
  const [certificationError, setCertificationError] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    fetchProfile(language).then((result) => {
      if (!active) return;
      if (result.ok) {
        const next = toValues(result.user);
        setUser(result.user);
        setValues(next);
        setSaved(next);
        setImageUrl(result.user.information?.image_url ?? null);
        setStatus("READY");
        return;
      }
      if (result.code === "UNAUTHORIZED") {
        refreshIdentity();
        return;
      }
      setFeedback({ type: "error", text: result.message });
      setStatus("FAILURE");
    });
    return () => {
      active = false;
    };
  }, [authenticated, language, refreshIdentity]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!editor || !dialog || dialog.open) return;
    dialog.showModal();
  }, [editor]);

  useEffect(() => {
    if (!user || activeTab !== "experiences") return;
    let active = true;
    fetchExperiences(user.id, language).then((result) => {
      if (!active) return;
      if (result.ok) {
        setExperiences(result.experiences);
        setExperiencesStatus("READY");
        return;
      }
      setExperiencesStatus("READY");
      if (result.code === "UNAUTHORIZED") {
        refreshIdentity();
        return;
      }
      setFeedback({ type: "error", text: result.message });
    });
    return () => {
      active = false;
    };
  }, [user, activeTab, language, experiencesReload, refreshIdentity]);

  useEffect(() => {
    if (!user || activeTab !== "projects") return;
    let active = true;
    fetchProjects(user.id, language).then((result) => {
      if (!active) return;
      if (result.ok) {
        setProjects(result.projects);
        setProjectsStatus("READY");
        return;
      }
      setProjectsStatus("READY");
      if (result.code === "UNAUTHORIZED") {
        refreshIdentity();
        return;
      }
      setFeedback({ type: "error", text: result.message });
    });
    return () => {
      active = false;
    };
  }, [user, activeTab, language, projectsReload, refreshIdentity]);

  useEffect(() => {
    if (!user || activeTab !== "contributions") return;
    let active = true;
    fetchContributions(user.id, language).then((result) => {
      if (!active) return;
      if (result.ok) {
        setContributions(result.contributions);
        setContributionsStatus("READY");
        return;
      }
      setContributionsStatus("READY");
      if (result.code === "UNAUTHORIZED") {
        refreshIdentity();
        return;
      }
      setFeedback({ type: "error", text: result.message });
    });
    return () => {
      active = false;
    };
  }, [user, activeTab, language, contributionsReload, refreshIdentity]);

  useEffect(() => {
    if (!user || activeTab !== "articles") return;
    let active = true;
    fetchArticles(user.id, language).then((result) => {
      if (!active) return;
      if (result.ok) {
        setArticles(result.articles);
        setArticlesStatus("READY");
        return;
      }
      setArticlesStatus("READY");
      if (result.code === "UNAUTHORIZED") {
        refreshIdentity();
        return;
      }
      setFeedback({ type: "error", text: result.message });
    });
    return () => {
      active = false;
    };
  }, [user, activeTab, language, articlesReload, refreshIdentity]);

  useEffect(() => {
    if (!user || activeTab !== "certifications") return;
    let active = true;
    fetchCertifications(user.id, language).then((result) => {
      if (!active) return;
      if (result.ok) {
        setCertifications(result.certifications);
        setCertificationsStatus("READY");
        return;
      }
      setCertificationsStatus("READY");
      if (result.code === "UNAUTHORIZED") {
        refreshIdentity();
        return;
      }
      setFeedback({ type: "error", text: result.message });
    });
    return () => {
      active = false;
    };
  }, [user, activeTab, language, certificationsReload, refreshIdentity]);

  useEffect(() => {
    const dialog = projectDialogRef.current;
    if (!projectEditor || !dialog || dialog.open) return;
    dialog.showModal();
  }, [projectEditor]);

  useEffect(() => {
    const dialog = contributionDialogRef.current;
    if (!contributionEditor || !dialog || dialog.open) return;
    dialog.showModal();
  }, [contributionEditor]);

  useEffect(() => {
    const dialog = articleDialogRef.current;
    if (!articleEditor || !dialog || dialog.open) return;
    dialog.showModal();
  }, [articleEditor]);

  const openProjectEditor = async (project: Project | null) => {
    setProjectError(null);
    setProjectRepository(project?.repository_url ?? "");
    setProjectWebsite(project?.website_url ?? "");
    setProjectTagIds(project?.tags.map((tag) => tag.id) ?? []);
    setProjectTitles({ ES: "", EN: "" });
    setProjectDescriptions({ ES: "", EN: "" });
    setProjectEditor({ id: project?.id ?? null });
    if (!project || !user) return;
    for (const target of LANGUAGES) {
      const item = await fetchProject(user.id, project.id, target);
      if (!item) continue;
      setProjectTitles((current) => ({
        ...current,
        [target]: item.translation.title,
      }));
      setProjectDescriptions((current) => ({
        ...current,
        [target]: item.translation.description,
      }));
    }
  };

  const closeProjectEditor = () => {
    projectDialogRef.current?.close();
    setProjectEditor(null);
  };

  const toggleProjectTag = (id: string) => {
    setProjectTagIds((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  };

  const handleProjectSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (!projectEditor) return;
    const translations = LANGUAGES.filter(
      (target) => projectTitles[target].trim().length > 0,
    ).map((target) => ({
      language: target,
      title: projectTitles[target].trim(),
      description: projectDescriptions[target].trim(),
    }));
    if (translations.length === 0) {
      setProjectError(text.projectRequired);
      return;
    }
    setProjectPending(true);
    setProjectError(null);
    const payload = {
      repository_url: projectRepository.trim(),
      website_url: projectWebsite.trim() || null,
      tag_ids: projectTagIds,
      translations,
    };
    const result = projectEditor.id
      ? await updateProject(projectEditor.id, payload, language)
      : await createProject(payload, language);
    setProjectPending(false);
    if (!result.ok) {
      setProjectError(result.message);
      return;
    }
    closeProjectEditor();
    setProjectsReload((value) => value + 1);
    setFeedback({ type: "success", text: text.projectSaved });
  };

  const openContributionEditor = async (contribution: Contribution | null) => {
    setContributionError(null);
    setContributionProject(contribution?.project_url ?? "");
    setContributionPullRequest(contribution?.pull_request_url ?? "");
    setContributionTitles({ ES: "", EN: "" });
    setContributionDescriptions({ ES: "", EN: "" });
    setContributionEditor({ id: contribution?.id ?? null });
    if (!contribution || !user) return;
    for (const target of LANGUAGES) {
      const item = await fetchContribution(user.id, contribution.id, target);
      if (!item) continue;
      setContributionTitles((current) => ({
        ...current,
        [target]: item.translation.title,
      }));
      setContributionDescriptions((current) => ({
        ...current,
        [target]: item.translation.description,
      }));
    }
  };

  const closeContributionEditor = () => {
    contributionDialogRef.current?.close();
    setContributionEditor(null);
  };

  const handleContributionSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (!contributionEditor) return;
    const translations = LANGUAGES.filter(
      (target) => contributionTitles[target].trim().length > 0,
    ).map((target) => ({
      language: target,
      title: contributionTitles[target].trim(),
      description: contributionDescriptions[target].trim(),
    }));
    if (translations.length === 0) {
      setContributionError(text.contributionRequired);
      return;
    }
    setContributionPending(true);
    setContributionError(null);
    const payload = {
      project_url: contributionProject.trim() || null,
      pull_request_url: contributionPullRequest.trim() || null,
      translations,
    };
    const result = contributionEditor.id
      ? await updateContribution(contributionEditor.id, payload, language)
      : await createContribution(payload, language);
    setContributionPending(false);
    if (!result.ok) {
      setContributionError(result.message);
      return;
    }
    closeContributionEditor();
    setContributionsReload((value) => value + 1);
    setFeedback({ type: "success", text: text.contributionSaved });
  };

  const handleContributionDelete = async (id: string) => {
    if (!window.confirm(text.contributionDeleteConfirm)) return;
    const result = await deleteContribution(id, language);
    if (!result.ok) {
      setFeedback({ type: "error", text: result.message });
      return;
    }
    setContributionsReload((value) => value + 1);
  };

  const openArticleEditor = async (article: Article | null) => {
    setArticleError(null);
    setArticleFile(null);
    setArticleFileUrl(null);
    setArticleImage(article?.image_url ?? null);
    setArticleTagIds(article?.tags.map((tag) => tag.id) ?? []);
    setArticleParentId(article?.parent_id ?? null);
    if (!article) {
      setArticleEditor({ id: null, values: emptyArticleValues() });
      return;
    }
    if (!user) return;
    const results = await Promise.all(
      LANGUAGES.map((target) => fetchArticle(user.id, article.id, target)),
    );
    const broken = results.find((result) => !result.ok);
    if (broken && !broken.ok) {
      setFeedback({ type: "error", text: broken.message });
      return;
    }
    const values = emptyArticleValues();
    results.forEach((result, index) => {
      if (!result.ok || !result.article) return;
      const target = LANGUAGES[index];
      values[target] = {
        title: result.article.translation.title,
        description: result.article.translation.description,
        body: result.article.translation.raw_markdown ?? "",
      };
    });
    if (values[language].title.trim().length === 0) {
      setFeedback({ type: "error", text: text.articleLoadFailed });
      return;
    }
    setArticleEditor({ id: article.id, values });
  };

  const handleArticleDialogClose = () => {
    if (articleFileUrl) URL.revokeObjectURL(articleFileUrl);
    setArticleEditor(null);
    setArticleFile(null);
    setArticleFileUrl(null);
  };

  const closeArticleEditor = () => {
    articleDialogRef.current?.close();
  };

  const handleArticleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.files?.[0] ?? null;
    if (articleFileUrl) URL.revokeObjectURL(articleFileUrl);
    setArticleFile(next);
    setArticleFileUrl(next ? URL.createObjectURL(next) : null);
  };

  const setArticleValue = (
    target: Language,
    field: "title" | "description" | "body",
    value: string,
  ) => {
    setArticleEditor((current) =>
      current
        ? {
            ...current,
            values: {
              ...current.values,
              [target]: { ...current.values[target], [field]: value },
            },
          }
        : current,
    );
  };

  const toggleArticleTag = (id: string) => {
    setArticleTagIds((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  };

  const handleArticleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!articleEditor) return;
    const translations = LANGUAGES.filter(
      (target) => articleEditor.values[target].title.trim().length > 0,
    ).map((target) => ({
      language: target,
      title: articleEditor.values[target].title.trim(),
      description: articleEditor.values[target].description.trim(),
      raw_markdown: articleEditor.values[target].body,
    }));
    if (translations.length === 0) {
      setArticleError(text.articleRequired);
      return;
    }
    if (!articleEditor.id && !articleFile) {
      setArticleError(text.articleImageRequired);
      return;
    }
    setSavingArticle(true);
    setArticleError(null);
    const payload = {
      image: articleFile,
      tag_ids: articleTagIds,
      parent_id: articleParentId,
      translations,
    };
    const result = articleEditor.id
      ? await updateArticle(articleEditor.id, payload, language)
      : await createArticle(payload, language);
    setSavingArticle(false);
    if (!result.ok) {
      if (result.code === "UNAUTHORIZED") {
        refreshIdentity();
        return;
      }
      setArticleError(result.message);
      return;
    }
    closeArticleEditor();
    setArticlesReload((value) => value + 1);
    setFeedback({ type: "success", text: text.articleSaved });
  };

  const handleArticleDelete = async (id: string) => {
    if (!window.confirm(text.articleDeleteConfirm)) return;
    const result = await deleteArticle(id, language);
    if (!result.ok) {
      setFeedback({ type: "error", text: result.message });
      return;
    }
    setArticlesReload((value) => value + 1);
  };

  const openCertificationEditor = async (
    certification: Certification | null,
  ) => {
    setCertificationError(null);
    setCertificationFile(null);
    if (!certification) {
      setCertificationEditor({
        id: null,
        values: emptyCertificationValues(),
        documentUrl: null,
      });
      return;
    }
    if (!user) return;
    const results = await Promise.all(
      LANGUAGES.map((target) =>
        fetchCertification(user.id, certification.id, target),
      ),
    );
    const broken = results.find((result) => !result.ok);
    if (broken && !broken.ok) {
      setFeedback({ type: "error", text: broken.message });
      return;
    }
    const values = emptyCertificationValues();
    results.forEach((result, index) => {
      if (!result.ok || !result.certification) return;
      const target = LANGUAGES[index];
      values[target] = {
        title: result.certification.translation.title,
        description: result.certification.translation.description,
      };
    });
    setCertificationEditor({
      id: certification.id,
      values,
      documentUrl: certification.document_url,
    });
  };

  const handleCertificationDialogClose = () => {
    setCertificationEditor(null);
    setCertificationFile(null);
  };

  const closeCertificationEditor = () => {
    certificationDialogRef.current?.close();
  };

  const setCertificationValue = (
    target: Language,
    field: "title" | "description",
    value: string,
  ) => {
    setCertificationEditor((current) =>
      current
        ? {
            ...current,
            values: {
              ...current.values,
              [target]: { ...current.values[target], [field]: value },
            },
          }
        : current,
    );
  };

  const handleCertificationSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (!certificationEditor) return;
    const translations = LANGUAGES.filter(
      (target) => certificationEditor.values[target].title.trim().length > 0,
    ).map((target) => ({
      language: target,
      title: certificationEditor.values[target].title.trim(),
      description: certificationEditor.values[target].description.trim(),
    }));
    if (translations.length === 0) {
      setCertificationError(text.certificationRequired);
      return;
    }
    if (!certificationEditor.id && !certificationFile) {
      setCertificationError(text.certificationDocumentRequired);
      return;
    }
    setSavingCertification(true);
    setCertificationError(null);
    const payload = { document: certificationFile, translations };
    const result = certificationEditor.id
      ? await updateCertification(certificationEditor.id, payload, language)
      : await createCertification(payload, language);
    setSavingCertification(false);
    if (!result.ok) {
      if (result.code === "UNAUTHORIZED") {
        refreshIdentity();
        return;
      }
      setCertificationError(result.message);
      return;
    }
    closeCertificationEditor();
    setCertificationsReload((value) => value + 1);
    setFeedback({ type: "success", text: text.certificationSaved });
  };

  const handleCertificationDelete = async (id: string) => {
    if (!window.confirm(text.certificationDeleteConfirm)) return;
    const result = await deleteCertification(id, language);
    if (!result.ok) {
      setFeedback({ type: "error", text: result.message });
      return;
    }
    setCertificationsReload((value) => value + 1);
  };

  useEffect(() => {
    const dialog = certificationDialogRef.current;
    if (!certificationEditor || !dialog || dialog.open) return;
    dialog.showModal();
  }, [certificationEditor]);

  const handleProjectDelete = async (id: string) => {
    if (!window.confirm(text.projectDeleteConfirm)) return;
    const result = await deleteProject(id, language);
    if (!result.ok) {
      setFeedback({ type: "error", text: result.message });
      return;
    }
    setProjectsReload((value) => value + 1);
  };

  const handleProjectMove = async (project: Project, direction: -1 | 1) => {
    const index = projects.findIndex((item) => item.id === project.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= projects.length) return;
    const ids = projects.map((item) => item.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    setReorderingProjects(true);
    const result = await reorderProjects(ids, language);
    setReorderingProjects(false);
    if (!result.ok) {
      if (result.code === "UNAUTHORIZED") {
        refreshIdentity();
        return;
      }
      setFeedback({ type: "error", text: result.message });
      return;
    }
    setProjectsReload((value) => value + 1);
  };

  useEffect(() => {
    const dialog = experienceDialogRef.current;
    if (!experienceEditor || !dialog || dialog.open) return;
    dialog.showModal();
  }, [experienceEditor]);

  if (!authenticated) return <Navigate to="/login" replace />;

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setValues((current) =>
      current ? { ...current, [name as ProfileFieldName]: value } : current,
    );
  };

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    setFile(event.target.files?.[0] ?? null);
    setRemoveImage(false);
  };

  const handleRemoveImage = () => {
    setFile(null);
    setRemoveImage((current) => !current);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!values || !saved) return;

    const changed = changedFields(values, saved);
    if (changed.length === 0 && !values.password && !file && !removeImage) {
      setFeedback({ type: "error", text: text.noChanges });
      return;
    }

    const form = new FormData();
    changed.forEach((name) => form.append(name, values[name]));
    if (values.password) form.append("password", values.password);
    if (file) form.append("image", file);
    if (removeImage) form.append("remove_image", "true");

    setPending(true);
    const result = await updateProfile(form, language);
    setPending(false);

    if (!result.ok) {
      if (result.code === "UNAUTHORIZED") {
        refreshIdentity();
        return;
      }
      setFeedback({ type: "error", text: result.message });
      return;
    }

    const next = toValues(result.user);
    setUser(result.user);
    setValues(next);
    setSaved(next);
    setImageUrl(result.user.information?.image_url ?? null);
    setFile(null);
    setRemoveImage(false);
    refreshIdentity();
    setFeedback({ type: "success", text: text.saved });
  };

  const handleLogout = async () => {
    if (!window.confirm(text.logoutConfirm)) return;
    await logout();
    navigate("/login");
  };

  const handleDelete = async () => {
    if (!window.confirm(text.deleteConfirm)) return;
    setDeleting(true);
    const result = await deleteSession();
    setDeleting(false);
    if (!result.ok) {
      if (result.code === "UNAUTHORIZED") {
        refreshIdentity();
        return;
      }
      setFeedback({ type: "error", text: result.message });
      return;
    }
    navigate("/");
  };

  const openEditor = (tag: Tag | null) => {
    setEditor({ tag });
    setSkillName(tag?.name ?? "");
    setSkillOrder(tag?.order ?? tags.length + 1);
    setSkillDocs(tag?.docs_url ?? "");
    setSkillFilterable(tag?.filterable ?? true);
    setSkillFile(null);
    setSkillRemoveImage(false);
    setSkillError(null);
    setEditorAsTag(false);
  };

  const closeEditor = () => {
    dialogRef.current?.close();
    setEditor(null);
  };

  const handleSkillSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editor) return;

    const form = new FormData();
    form.append("name", skillName);
    form.append("docs_url", skillDocs);
    if (skillFile) form.append("image", skillFile);
    form.append("filterable", String(skillFilterable));
    form.append("order", String(skillOrder));
    if (editor.tag && skillRemoveImage && !skillFile) {
      form.append("remove_image", "true");
    }

    setSkillPending(true);
    const result = editor.tag
      ? await updateTag(editor.tag.id, form, language)
      : await createTag(form, language);
    setSkillPending(false);

    if (!result.ok) {
      if (result.code === "UNAUTHORIZED") {
        refreshIdentity();
        return;
      }
      setSkillError(result.message);
      return;
    }

    closeEditor();
    reload();
    setFeedback({ type: "success", text: text.skillSaved });
  };

  const handleSkillMove = async (tag: Tag, direction: -1 | 1) => {
    const index = tags.findIndex((item) => item.id === tag.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= tags.length) return;
    const ids = tags.map((item) => item.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    setReordering(true);
    const result = await reorderTags(ids, language);
    setReordering(false);
    if (!result.ok) {
      if (result.code === "UNAUTHORIZED") {
        refreshIdentity();
        return;
      }
      setFeedback({ type: "error", text: result.message });
      return;
    }
    reload();
  };

  const handleSkillDelete = async (tag: Tag) => {
    if (!window.confirm(text.skillDeleteConfirm)) return;
    const result = await deleteTag(tag.id, language);
    if (!result.ok) {
      if (result.code === "UNAUTHORIZED") {
        refreshIdentity();
        return;
      }
      setFeedback({ type: "error", text: result.message });
      return;
    }
    reload();
  };

  const formatPeriod = (experience: Experience) =>
    experience.end_date
      ? `${experience.start_date} — ${experience.end_date}`
      : `${experience.start_date} — ${text.experiencePresent}`;

  const openExperienceEditor = async (experience: Experience | null) => {
    setExperienceError(null);
    setExperienceWebsite(experience?.website_url ?? "");
    setExperienceStart(experience?.start_date ?? "");
    setExperienceEnd(experience?.end_date ?? "");
    setExperienceOrder(experience?.order ?? null);
    setExperienceFile(null);
    setExperienceRemoveImage(false);
    setExperienceTagIds(experience?.tags.map((tag) => tag.id) ?? []);
    setExperienceTitles({ ES: "", EN: "" });
    setExperienceDescriptions({ ES: "", EN: "" });
    setExperienceEditor({ id: experience?.id ?? null });

    if (!experience || !user) return;

    const [es, en] = await Promise.all([
      fetchExperience(user.id, experience.id, "ES"),
      fetchExperience(user.id, experience.id, "EN"),
    ]);
    setExperienceTitles({
      ES: es?.translation.title ?? "",
      EN: en?.translation.title ?? "",
    });
    setExperienceDescriptions({
      ES: es?.translation.description ?? "",
      EN: en?.translation.description ?? "",
    });
  };

  const closeExperienceEditor = () => {
    experienceDialogRef.current?.close();
    setExperienceEditor(null);
  };

  const handleExperienceSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!experienceEditor) return;

    const payload = {
      website_url: experienceWebsite.trim() || null,
      start_date: experienceStart,
      end_date: experienceEnd || null,
      order: experienceOrder,
      tag_ids: experienceTagIds,
      remove_image: experienceRemoveImage,
      image: experienceFile,
      translations: LANGUAGES.map((code) => ({
        language: code,
        title: experienceTitles[code].trim(),
        description: experienceDescriptions[code].trim(),
      })).filter(
        ({ title, description }) => title !== "" || description !== "",
      ),
    };

    setExperiencePending(true);
    const result = experienceEditor.id
      ? await updateExperience(experienceEditor.id, payload, language)
      : await createExperience(payload, language);
    setExperiencePending(false);

    if (!result.ok) {
      if (result.code === "UNAUTHORIZED") {
        refreshIdentity();
        return;
      }
      setExperienceError(result.message);
      return;
    }

    closeExperienceEditor();
    setExperiencesReload((current) => current + 1);
    setFeedback({ type: "success", text: text.experienceSaved });
  };

  const handleExperienceDelete = async (experience: Experience) => {
    if (!window.confirm(text.experienceDeleteConfirm)) return;
    const result = await deleteExperience(experience.id, language);
    if (!result.ok) {
      if (result.code === "UNAUTHORIZED") {
        refreshIdentity();
        return;
      }
      setFeedback({ type: "error", text: result.message });
      return;
    }
    setExperiencesReload((current) => current + 1);
  };

  const shownFields = FIELDS.filter(
    ({ name }) => name !== "password" || user?.provider === "LOCAL",
  );

  return (
    <PageLayout
      language={language}
      handleLanguage={handleLanguage}
      theme={theme}
      handleTheme={handleTheme}
      showAside={false}
    >
      <div className={styles.profile}>
        <div className={styles.profileHeader}>
          <Link className={styles.back} to="/portfolio">
            ← {text.back}
          </Link>
          <div className={styles.tabsRow}>
            <button
              type="button"
              className={styles.tabsScroll}
              onClick={() => scrollTabs(-1)}
              disabled={!tabsScroll.prev}
              aria-label={text.tabsScrollLeft}
            >
              ‹
            </button>
            <nav
              ref={tabsRef}
              className={styles.tabs}
              aria-label={text.sectionsLabel}
              onScroll={(event) => {
                const element = event.currentTarget;
                setTabsScroll({
                  prev: element.scrollLeft > 0,
                  next:
                    element.scrollLeft + element.clientWidth <
                    element.scrollWidth - 1,
                });
              }}
            >
              <button
                type="button"
                className={
                  activeTab === "info"
                    ? `${styles.tab} ${styles.tabActive}`
                    : styles.tab
                }
                aria-current={activeTab === "info"}
                onClick={() => switchTab("info")}
              >
                {text.tabInfo}
              </button>
              {showSkills ? (
                <button
                  type="button"
                  className={
                    activeTab === "skills"
                      ? `${styles.tab} ${styles.tabActive}`
                      : styles.tab
                  }
                  aria-current={activeTab === "skills"}
                  onClick={() => switchTab("skills")}
                >
                  {text.tabSkills}
                </button>
              ) : null}
              {showSkills ? (
                <button
                  type="button"
                  className={
                    activeTab === "experiences"
                      ? `${styles.tab} ${styles.tabActive}`
                      : styles.tab
                  }
                  aria-current={activeTab === "experiences"}
                  onClick={() => switchTab("experiences")}
                >
                  {text.tabExperiences}
                </button>
              ) : null}

              {availableTabs.includes("projects") ? (
                <button
                  type="button"
                  className={
                    activeTab === "projects"
                      ? `${styles.tab} ${styles.tabActive}`
                      : styles.tab
                  }
                  aria-current={activeTab === "projects"}
                  onClick={() => switchTab("projects")}
                >
                  {text.tabProjects}
                </button>
              ) : null}

              {availableTabs.includes("contributions") ? (
                <button
                  type="button"
                  className={
                    activeTab === "contributions"
                      ? `${styles.tab} ${styles.tabActive}`
                      : styles.tab
                  }
                  aria-current={activeTab === "contributions"}
                  onClick={() => switchTab("contributions")}
                >
                  {text.tabContributions}
                </button>
              ) : null}

              {availableTabs.includes("certifications") ? (
                <button
                  type="button"
                  className={
                    activeTab === "certifications"
                      ? `${styles.tab} ${styles.tabActive}`
                      : styles.tab
                  }
                  aria-current={activeTab === "certifications"}
                  onClick={() => switchTab("certifications")}
                >
                  {text.tabCertifications}
                </button>
              ) : null}
              {availableTabs.includes("articles") ? (
                <button
                  type="button"
                  className={
                    activeTab === "articles"
                      ? `${styles.tab} ${styles.tabActive}`
                      : styles.tab
                  }
                  aria-current={activeTab === "articles"}
                  onClick={() => switchTab("articles")}
                >
                  {text.tabArticles}
                </button>
              ) : null}

              {showAdministration ? (
                <button
                  type="button"
                  className={
                    activeTab === "administration"
                      ? `${styles.tab} ${styles.tabActive}`
                      : styles.tab
                  }
                  aria-current={activeTab === "administration"}
                  onClick={() => switchTab("administration")}
                >
                  {administrationText[language].tab}
                </button>
              ) : null}
            </nav>
            <button
              type="button"
              className={styles.tabsScroll}
              onClick={() => scrollTabs(1)}
              disabled={!tabsScroll.next}
              aria-label={text.tabsScrollRight}
            >
              ›
            </button>
          </div>
        </div>

        {status === "LOADING" && <p>{text.loading}</p>}

        <div
          key={activeTab}
          className={slide === "next" ? styles.slideNext : styles.slidePrev}
        >
          {status === "READY" && activeTab === "info" && values && saved ? (
            <form
              className={styles.form}
              onSubmit={handleSubmit}
              aria-labelledby="profile-title"
            >
              <h2 id="profile-title">{text.title}</h2>

              <div className={styles.photo}>
                {imageUrl && !removeImage ? (
                  <img
                    className={styles.image}
                    src={imageUrl}
                    alt={text.image}
                  />
                ) : null}
                <label className={styles.field}>
                  <span>{text.image}</span>
                  <input type="file" accept="image/*" onChange={handleFile} />
                </label>
                {imageUrl ? (
                  <label className={styles.checkbox}>
                    <input
                      type="checkbox"
                      checked={removeImage}
                      onChange={handleRemoveImage}
                    />
                    <span>{text.removeImage}</span>
                  </label>
                ) : null}
              </div>

              <div className={styles.fieldsGrid}>
                {user ? (
                  <>
                    <label className={styles.field}>
                      <span>{text.roleLabel}</span>
                      <input value={user.role} readOnly />
                    </label>
                    <label className={styles.field}>
                      <span>{text.providerLabel}</span>
                      <input value={user.provider} readOnly />
                    </label>
                  </>
                ) : null}
                {shownFields.map(({ name, type, autoComplete, readOnly }) => (
                  <label key={name} className={styles.field}>
                    <span>{text.fields[name]}</span>
                    <input
                      name={name}
                      type={type}
                      autoComplete={autoComplete}
                      value={values[name]}
                      readOnly={readOnly}
                      onChange={handleChange}
                    />
                  </label>
                ))}
              </div>

              {user && user.provider !== "LOCAL" ? (
                <p className={styles.hint}>{text.passwordUnavailable}</p>
              ) : null}

              {feedback ? (
                <p
                  className={
                    feedback.type === "error" ? styles.error : styles.success
                  }
                  role={feedback.type === "error" ? "alert" : "status"}
                >
                  {feedback.text}
                </p>
              ) : null}

              <div className={styles.actions}>
                <button type="submit" disabled={pending}>
                  {pending ? text.saving : text.save}
                </button>
              </div>
            </form>
          ) : null}

          {status === "FAILURE" && feedback ? (
            <p className={styles.error} role="alert">
              {feedback.text}
            </p>
          ) : null}

          {status === "READY" && activeTab === "skills" ? (
            <section
              className={`${styles.form} ${styles.skills}`}
              aria-labelledby="skills-title"
            >
              <div className={styles.skillsHeader}>
                <h2 id="skills-title" className={styles.skillsTitle}>
                  {text.skillsTitle}
                </h2>
              </div>

              <div className={styles.skillRow}>
                {canCreate ? (
                  <button
                    type="button"
                    className={`${styles.skillCard} ${styles.addCard}`}
                    onClick={() => openEditor(null)}
                    aria-label={text.addSkill}
                  >
                    <span className={styles.addIcon} aria-hidden="true">
                      +
                    </span>
                    <span className={styles.skillName}>{text.addSkill}</span>
                  </button>
                ) : null}

                {tags.map((tag, index) => (
                  <div key={tag.id} className={styles.skillCard}>
                    {tag.image_url != null ? (
                      <img
                        className={styles.skillImage}
                        src={tag.image_url}
                        alt=""
                        loading="lazy"
                      />
                    ) : (
                      <span
                        className={styles.skillPlaceholder}
                        aria-hidden="true"
                      >
                        {tag.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className={styles.skillLabel}>
                      <span className={styles.skillOrder}>{tag.order}</span>
                      <span className={styles.skillName}>{tag.name}</span>
                    </span>
                    <div className={styles.skillTools}>
                      {canUpdate ? (
                        <>
                          <button
                            type="button"
                            className={styles.iconButton}
                            onClick={() => handleSkillMove(tag, -1)}
                            disabled={reordering || index === 0}
                            aria-label={`${text.skillMoveLeft}: ${tag.name}`}
                          >
                            ◀
                          </button>
                          <button
                            type="button"
                            className={styles.iconButton}
                            onClick={() => handleSkillMove(tag, 1)}
                            disabled={reordering || index === tags.length - 1}
                            aria-label={`${text.skillMoveRight}: ${tag.name}`}
                          >
                            ▶
                          </button>
                          <button
                            type="button"
                            className={styles.iconButton}
                            onClick={() => openEditor(tag)}
                            aria-label={`${text.editSkill}: ${tag.name}`}
                          >
                            ✎
                          </button>
                        </>
                      ) : null}
                      {canDelete ? (
                        <button
                          type="button"
                          className={`${styles.iconButton} ${styles.danger}`}
                          onClick={() => handleSkillDelete(tag)}
                          aria-label={`${text.deleteSkill}: ${tag.name}`}
                        >
                          ✕
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>

              {tags.length === 0 ? (
                <p className={styles.hint}>{text.skillsEmpty}</p>
              ) : null}
            </section>
          ) : null}

          {status === "READY" && activeTab === "experiences" ? (
            <section
              className={`${styles.form} ${styles.experiences}`}
              aria-labelledby="experiences-title"
            >
              <div className={styles.skillsHeader}>
                <h2 id="experiences-title" className={styles.skillsTitle}>
                  {text.experiencesTitle}
                </h2>
                {canCreate ? (
                  <button
                    type="button"
                    className={styles.addButton}
                    onClick={() => openExperienceEditor(null)}
                  >
                    {text.addExperience}
                  </button>
                ) : null}
              </div>

              {experiencesStatus === "LOADING" ? (
                <p className={styles.hint}>{text.loading}</p>
              ) : null}

              <div className={styles.experienceList}>
                {experiences.map((experience) => (
                  <article
                    key={experience.id}
                    className={styles.experienceCard}
                  >
                    <div className={styles.experienceHeader}>
                      <h3 className={styles.experienceTitle}>
                        {experience.translation.title}
                      </h3>
                      <span className={styles.experiencePeriod}>
                        {formatPeriod(experience)}
                      </span>
                      <span className={styles.experienceOrder}>
                        #{experience.order}
                      </span>
                    </div>

                    {experience.image_url ? (
                      <img
                        className={styles.experienceImage}
                        src={experience.image_url}
                        alt=""
                        loading="lazy"
                      />
                    ) : null}
                    {experience.translation.description ? (
                      <p className={styles.experienceDescription}>
                        {experience.translation.description}
                      </p>
                    ) : null}

                    {experience.tags.length > 0 ? (
                      <ul className={styles.projectTags}>
                        {experience.tags.map((tag) => (
                          <li key={tag.id} className={styles.projectTag}>
                            {tag.name}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <div className={styles.experienceTools}>
                      {experience.website_url ? (
                        <a
                          className={styles.experienceLink}
                          href={experience.website_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {text.experienceWebsite}
                        </a>
                      ) : null}
                      {canUpdate ? (
                        <button
                          type="button"
                          className={styles.iconButton}
                          onClick={() => openExperienceEditor(experience)}
                          aria-label={`${text.editExperience}: ${experience.translation.title}`}
                        >
                          ✎
                        </button>
                      ) : null}
                      {canDelete ? (
                        <button
                          type="button"
                          className={`${styles.iconButton} ${styles.danger}`}
                          onClick={() => handleExperienceDelete(experience)}
                          aria-label={`${text.deleteExperience}: ${experience.translation.title}`}
                        >
                          ✕
                        </button>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>

              {experiencesStatus === "READY" && experiences.length === 0 ? (
                <p className={styles.hint}>{text.experiencesEmpty}</p>
              ) : null}
            </section>
          ) : null}

          {status === "READY" && activeTab === "projects" ? (
            <section
              className={`${styles.form} ${styles.experiences}`}
              aria-labelledby="projects-title"
            >
              <div className={styles.skillsHeader}>
                <h2 id="projects-title" className={styles.skillsTitle}>
                  {text.projectsTitle}
                </h2>
                {canCreate ? (
                  <button
                    type="button"
                    className={styles.addButton}
                    onClick={() => openProjectEditor(null)}
                  >
                    {text.addProject}
                  </button>
                ) : null}
              </div>

              {projectsStatus === "LOADING" ? (
                <p className={styles.hint}>{text.loading}</p>
              ) : null}

              <div className={styles.experienceList}>
                {projects.map((project, index) => (
                  <article key={project.id} className={styles.experienceCard}>
                    <div className={styles.experienceHeader}>
                      <h3 className={styles.experienceTitle}>
                        {project.translation.title}
                      </h3>
                      <span className={styles.experienceOrder}>
                        #{project.order}
                      </span>
                    </div>

                    {project.translation.description ? (
                      <p className={styles.experienceDescription}>
                        {project.translation.description}
                      </p>
                    ) : null}

                    <div className={styles.experienceTools}>
                      {project.tags.length > 0 ? (
                        <ul className={styles.projectTags}>
                          {project.tags.map((tag) => (
                            <li key={tag.id} className={styles.projectTag}>
                              {tag.name}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      <a
                        className={styles.experienceLink}
                        href={project.repository_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {text.projectRepository}
                      </a>
                      {project.website_url ? (
                        <a
                          className={styles.experienceLink}
                          href={project.website_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {text.projectWebsite}
                        </a>
                      ) : null}
                      {canUpdate ? (
                        <>
                          <button
                            type="button"
                            className={styles.iconButton}
                            onClick={() => handleProjectMove(project, -1)}
                            disabled={reorderingProjects || index === 0}
                            aria-label={`${text.projectMoveLeft}: ${project.translation.title}`}
                          >
                            ◀
                          </button>
                          <button
                            type="button"
                            className={styles.iconButton}
                            onClick={() => handleProjectMove(project, 1)}
                            disabled={
                              reorderingProjects ||
                              index === projects.length - 1
                            }
                            aria-label={`${text.projectMoveRight}: ${project.translation.title}`}
                          >
                            ▶
                          </button>
                          <button
                            type="button"
                            className={styles.iconButton}
                            onClick={() => openProjectEditor(project)}
                            aria-label={`${text.editProject}: ${project.translation.title}`}
                          >
                            ✎
                          </button>
                        </>
                      ) : null}
                      {canDelete ? (
                        <button
                          type="button"
                          className={`${styles.iconButton} ${styles.danger}`}
                          onClick={() => handleProjectDelete(project.id)}
                          aria-label={`${text.deleteProject}: ${project.translation.title}`}
                        >
                          ✕
                        </button>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>

              {projectsStatus === "READY" && projects.length === 0 ? (
                <p className={styles.hint}>{text.projectsEmpty}</p>
              ) : null}
            </section>
          ) : null}

          {status === "READY" && activeTab === "contributions" ? (
            <section
              className={`${styles.form} ${styles.experiences}`}
              aria-labelledby="contributions-title"
            >
              <div className={styles.skillsHeader}>
                <h2 id="contributions-title" className={styles.skillsTitle}>
                  {text.contributionsTitle}
                </h2>
                {canCreate ? (
                  <button
                    type="button"
                    className={styles.addButton}
                    onClick={() => openContributionEditor(null)}
                  >
                    {text.addContribution}
                  </button>
                ) : null}
              </div>

              {contributionsStatus === "LOADING" ? (
                <p className={styles.hint}>{text.loading}</p>
              ) : null}

              <div className={styles.experienceList}>
                {contributions.map((contribution) => (
                  <article
                    key={contribution.id}
                    className={styles.experienceCard}
                  >
                    <div className={styles.experienceHeader}>
                      <h3 className={styles.experienceTitle}>
                        {contribution.translation.title}
                      </h3>
                    </div>

                    {contribution.translation.description ? (
                      <p className={styles.experienceDescription}>
                        {contribution.translation.description}
                      </p>
                    ) : null}

                    <div className={styles.experienceTools}>
                      {contribution.project_url ? (
                        <a
                          className={styles.experienceLink}
                          href={contribution.project_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {text.contributionProject}
                        </a>
                      ) : null}
                      {contribution.pull_request_url ? (
                        <a
                          className={styles.experienceLink}
                          href={contribution.pull_request_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {text.contributionPullRequest}
                        </a>
                      ) : null}
                      {canUpdate ? (
                        <button
                          type="button"
                          className={styles.iconButton}
                          onClick={() => openContributionEditor(contribution)}
                          aria-label={`${text.editContribution}: ${contribution.translation.title}`}
                        >
                          ✎
                        </button>
                      ) : null}
                      {canDelete ? (
                        <button
                          type="button"
                          className={`${styles.iconButton} ${styles.danger}`}
                          onClick={() =>
                            handleContributionDelete(contribution.id)
                          }
                          aria-label={`${text.deleteContribution}: ${contribution.translation.title}`}
                        >
                          ✕
                        </button>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>

              {contributionsStatus === "READY" && contributions.length === 0 ? (
                <p className={styles.hint}>{text.contributionsEmpty}</p>
              ) : null}
            </section>
          ) : null}

          {status === "READY" && activeTab === "articles" ? (
            <section
              className={`${styles.form} ${styles.experiences}`}
              aria-labelledby="articles-title"
            >
              <div className={styles.skillsHeader}>
                <h2 id="articles-title" className={styles.skillsTitle}>
                  {text.articlesTitle}
                </h2>
                {canCreateArticle ? (
                  <button
                    type="button"
                    className={styles.addButton}
                    onClick={() => openArticleEditor(null)}
                  >
                    {text.addArticle}
                  </button>
                ) : null}
              </div>

              {articlesStatus === "LOADING" ? (
                <p className={styles.hint}>{text.loading}</p>
              ) : null}

              <div className={styles.experienceList}>
                {articles.map((article) => (
                  <article key={article.id} className={styles.experienceCard}>
                    <div className={styles.experienceHeader}>
                      <h3 className={styles.experienceTitle}>
                        {article.translation.title}
                      </h3>
                      <span className={styles.experiencePeriod}>
                        {text.articleUpdated}{" "}
                        {new Date(
                          article.translation.updated_at,
                        ).toLocaleDateString(language.toLowerCase())}
                      </span>
                    </div>

                    <img
                      className={styles.experienceImage}
                      src={article.image_url}
                      alt=""
                    />

                    {article.translation.description ? (
                      <p className={styles.experienceDescription}>
                        {article.translation.description}
                      </p>
                    ) : null}

                    <div className={styles.experienceTools}>
                      {article.tags.length > 0 ? (
                        <ul className={styles.projectTags}>
                          {article.tags.map((tag) => (
                            <li key={tag.id} className={styles.projectTag}>
                              {tag.name}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      {canUpdateArticle ? (
                        <button
                          type="button"
                          className={styles.iconButton}
                          onClick={() => openArticleEditor(article)}
                          aria-label={`${text.editArticle}: ${article.translation.title}`}
                        >
                          ✎
                        </button>
                      ) : null}
                      {canDeleteArticle ? (
                        <button
                          type="button"
                          className={`${styles.iconButton} ${styles.danger}`}
                          onClick={() => handleArticleDelete(article.id)}
                          aria-label={`${text.deleteArticle}: ${article.translation.title}`}
                        >
                          ✕
                        </button>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>

              {articlesStatus === "READY" && articles.length === 0 ? (
                <p className={styles.hint}>{text.articlesEmpty}</p>
              ) : null}
            </section>
          ) : null}

          {status === "READY" && activeTab === "certifications" ? (
            <section
              className={`${styles.form} ${styles.experiences}`}
              aria-labelledby="certifications-title"
            >
              <div className={styles.skillsHeader}>
                <h2 id="certifications-title" className={styles.skillsTitle}>
                  {text.certificationsTitle}
                </h2>
                {canCreate ? (
                  <button
                    type="button"
                    className={styles.addButton}
                    onClick={() => openCertificationEditor(null)}
                  >
                    {text.addCertification}
                  </button>
                ) : null}
              </div>

              {certificationsStatus === "LOADING" ? (
                <p className={styles.hint}>{text.loading}</p>
              ) : null}

              <div className={styles.experienceList}>
                {certifications.map((certification) => (
                  <article
                    key={certification.id}
                    className={styles.experienceCard}
                  >
                    <div className={styles.experienceHeader}>
                      <h3 className={styles.experienceTitle}>
                        {certification.translation.title}
                      </h3>
                    </div>

                    {certification.translation.description ? (
                      <p className={styles.experienceDescription}>
                        {certification.translation.description}
                      </p>
                    ) : null}

                    <div className={styles.experienceTools}>
                      <a
                        className={styles.experienceLink}
                        href={certification.document_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {text.certificationOpenDocument}
                      </a>
                      {canUpdate ? (
                        <button
                          type="button"
                          className={styles.iconButton}
                          onClick={() => openCertificationEditor(certification)}
                          aria-label={`${text.editCertification}: ${certification.translation.title}`}
                        >
                          ✎
                        </button>
                      ) : null}
                      {canDelete ? (
                        <button
                          type="button"
                          className={`${styles.iconButton} ${styles.danger}`}
                          onClick={() =>
                            handleCertificationDelete(certification.id)
                          }
                          aria-label={`${text.deleteCertification}: ${certification.translation.title}`}
                        >
                          ✕
                        </button>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>

              {certificationsStatus === "READY" &&
              certifications.length === 0 ? (
                <p className={styles.hint}>{text.certificationsEmpty}</p>
              ) : null}
            </section>
          ) : null}

          {activeTab === "administration" ? (
            <AdministrationTab language={language} />
          ) : null}
        </div>

        <section className={styles.accountActions}>
          <button type="button" onClick={handleLogout} disabled={deleting}>
            {text.logout}
          </button>
          <button
            type="button"
            className={styles.danger}
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? text.deleting : text.deleteAccount}
          </button>
        </section>
      </div>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        onClose={() => setEditor(null)}
      >
        {editor ? (
          <form className={styles.dialogForm} onSubmit={handleSkillSubmit}>
            <h3>
              {editor.tag
                ? text.editSkill
                : editorAsTag
                  ? text.addTag
                  : text.addSkill}
            </h3>

            <label className={styles.field}>
              <span>{text.skillName}</span>
              <input
                value={skillName}
                onChange={(event) => setSkillName(event.target.value)}
                maxLength={50}
                required
                autoComplete="off"
              />
            </label>

            <label className={styles.field}>
              <span>{text.skillOrder}</span>
              <input
                type="number"
                min={1}
                max={editor.tag ? tags.length : tags.length + 1}
                value={skillOrder}
                onChange={(event) => setSkillOrder(Number(event.target.value))}
                required
              />
              <span className={styles.hint}>{text.skillOrderHint}</span>
            </label>

            <label className={styles.field}>
              <span>{text.skillDocs}</span>
              <input
                type="url"
                value={skillDocs}
                onChange={(event) => setSkillDocs(event.target.value)}
                placeholder="https://..."
              />
            </label>

            <label className={styles.field}>
              <span>{text.skillImage}</span>
              <input
                type="file"
                accept=".svg,image/svg+xml"
                onChange={(event) =>
                  setSkillFile(event.target.files?.[0] ?? null)
                }
              />
            </label>

            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={skillFilterable}
                onChange={() => setSkillFilterable((current) => !current)}
              />
              <span>{text.skillFilterable}</span>
            </label>

            {editor.tag?.image_url != null && skillFile == null ? (
              <label className={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={skillRemoveImage}
                  onChange={() => setSkillRemoveImage((current) => !current)}
                />
                <span>{text.skillRemoveImage}</span>
              </label>
            ) : null}

            {skillError ? (
              <p className={styles.error} role="alert">
                {skillError}
              </p>
            ) : null}

            <div className={styles.actions}>
              <button type="submit" disabled={skillPending}>
                {skillPending
                  ? text.skillSaving
                  : editor.tag
                    ? text.skillSave
                    : text.skillCreate}
              </button>
              <button
                type="button"
                onClick={closeEditor}
                disabled={skillPending}
              >
                {text.skillCancel}
              </button>
            </div>
          </form>
        ) : null}
      </dialog>

      <dialog
        ref={experienceDialogRef}
        className={`${styles.dialog} ${styles.dialogTall}`}
        onClose={() => setExperienceEditor(null)}
      >
        {experienceEditor ? (
          <form className={styles.dialogForm} onSubmit={handleExperienceSubmit}>
            <h3>
              {experienceEditor.id ? text.editExperience : text.addExperience}
            </h3>

            <div className={styles.fieldsGrid}>
              <label className={styles.field}>
                <span>{text.experienceStart}</span>
                <input
                  type="date"
                  value={experienceStart}
                  onChange={(event) => setExperienceStart(event.target.value)}
                  required
                />
              </label>

              <label className={styles.field}>
                <span>{text.experienceEnd}</span>
                <input
                  type="date"
                  value={experienceEnd}
                  onChange={(event) => setExperienceEnd(event.target.value)}
                />
              </label>
            </div>

            <label className={styles.field}>
              <span>{text.experienceWebsite}</span>
              <input
                type="url"
                value={experienceWebsite}
                onChange={(event) => setExperienceWebsite(event.target.value)}
                placeholder="https://..."
              />
            </label>

            <div className={styles.fieldsGrid}>
              <label className={styles.field}>
                <span>{text.experienceOrder}</span>
                <input
                  type="number"
                  min={1}
                  value={experienceOrder ?? ""}
                  onChange={(event) =>
                    setExperienceOrder(
                      event.target.value === ""
                        ? null
                        : Number(event.target.value),
                    )
                  }
                />
              </label>

              <label className={styles.field}>
                <span>{text.experienceImage}</span>
                <input
                  type="file"
                  accept=".svg,.webp,image/svg+xml,image/webp"
                  onChange={(event) =>
                    setExperienceFile(event.target.files?.[0] ?? null)
                  }
                />
              </label>
            </div>

            {experienceEditor.id && experienceFile == null ? (
              <label className={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={experienceRemoveImage}
                  onChange={() =>
                    setExperienceRemoveImage((current) => !current)
                  }
                />
                <span>{text.experienceRemoveImage}</span>
              </label>
            ) : null}

            <fieldset className={`${styles.field} ${styles.tagField}`}>
              <legend>{text.projectTags}</legend>
              <div className={styles.tagPicker}>
                {tags.map((tag) => (
                  <label
                    key={tag.id}
                    className={
                      experienceTagIds.includes(tag.id)
                        ? `${styles.tagChip} ${styles.tagChipSelected}`
                        : styles.tagChip
                    }
                  >
                    <input
                      type="checkbox"
                      checked={experienceTagIds.includes(tag.id)}
                      onChange={() =>
                        setExperienceTagIds((current) =>
                          current.includes(tag.id)
                            ? current.filter((value) => value !== tag.id)
                            : [...current, tag.id],
                        )
                      }
                    />
                    {tag.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className={styles.languages}>
              <legend>{text.experienceTranslations}</legend>
              {LANGUAGES.map((code) => (
                <div key={code} className={styles.languageBlock}>
                  <h4>{code}</h4>
                  <label className={styles.field}>
                    <span>{text.experienceTitle}</span>
                    <input
                      value={experienceTitles[code]}
                      maxLength={100}
                      onChange={(event) =>
                        setExperienceTitles((current) => ({
                          ...current,
                          [code]: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className={styles.field}>
                    <span>{text.experienceDescription}</span>
                    <textarea
                      rows={4}
                      maxLength={1000}
                      value={experienceDescriptions[code]}
                      onChange={(event) =>
                        setExperienceDescriptions((current) => ({
                          ...current,
                          [code]: event.target.value,
                        }))
                      }
                    />
                  </label>
                </div>
              ))}
            </fieldset>

            {experienceError ? (
              <p className={styles.error} role="alert">
                {experienceError}
              </p>
            ) : null}

            <div className={styles.actions}>
              <button type="submit" disabled={experiencePending}>
                {experiencePending
                  ? text.experienceSaving
                  : experienceEditor.id
                    ? text.experienceSave
                    : text.experienceCreate}
              </button>
              <button
                type="button"
                onClick={closeExperienceEditor}
                disabled={experiencePending}
              >
                {text.experienceCancel}
              </button>
            </div>
          </form>
        ) : null}
      </dialog>

      <dialog
        ref={projectDialogRef}
        className={`${styles.dialog} ${styles.dialogTall} ${styles.dialogWide}`}
        onClose={() => setProjectEditor(null)}
      >
        {projectEditor ? (
          <form className={styles.dialogForm} onSubmit={handleProjectSubmit}>
            <h3>{projectEditor.id ? text.editProject : text.addProject}</h3>

            <label className={styles.field}>
              <span>{text.projectRepository}</span>
              <input
                type="url"
                value={projectRepository}
                onChange={(event) => setProjectRepository(event.target.value)}
                placeholder="https://..."
                required
              />
            </label>

            <label className={styles.field}>
              <span>{text.projectWebsite}</span>
              <input
                type="url"
                value={projectWebsite}
                onChange={(event) => setProjectWebsite(event.target.value)}
                placeholder="https://..."
              />
            </label>

            {tags.length > 0 ? (
              <fieldset className={`${styles.field} ${styles.tagField}`}>
                <legend>{text.projectTags}</legend>
                <div className={styles.tagPicker}>
                  {tags.map((tag) => (
                    <label
                      key={tag.id}
                      className={
                        projectTagIds.includes(tag.id)
                          ? `${styles.tagChip} ${styles.tagChipSelected}`
                          : styles.tagChip
                      }
                    >
                      <input
                        type="checkbox"
                        checked={projectTagIds.includes(tag.id)}
                        onChange={() => toggleProjectTag(tag.id)}
                      />
                      <span>{tag.name}</span>
                    </label>
                  ))}
                  <button
                    type="button"
                    className={styles.addTagChip}
                    onClick={() => {
                      openEditor(null);
                      setEditorAsTag(true);
                      dialogRef.current?.showModal();
                    }}
                  >
                    {text.addTag}
                  </button>
                </div>
              </fieldset>
            ) : null}

            {LANGUAGES.map((target) => (
              <fieldset
                key={target}
                className={`${styles.field} ${styles.translationsField}`}
              >
                <legend>{`${text.projectTranslations} ${target}`}</legend>
                <label className={styles.field}>
                  <span>{text.projectTitle}</span>
                  <input
                    value={projectTitles[target]}
                    onChange={(event) =>
                      setProjectTitles((current) => ({
                        ...current,
                        [target]: event.target.value,
                      }))
                    }
                  />
                </label>
                <label className={styles.field}>
                  <span>{text.projectDescription}</span>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={projectDescriptions[target]}
                    onChange={(event) =>
                      setProjectDescriptions((current) => ({
                        ...current,
                        [target]: event.target.value,
                      }))
                    }
                  />
                </label>
              </fieldset>
            ))}

            {projectError ? (
              <p className={styles.error} role="alert">
                {projectError}
              </p>
            ) : null}

            <div className={styles.actions}>
              <button type="submit" disabled={projectPending}>
                {projectPending
                  ? text.projectSaving
                  : projectEditor.id
                    ? text.projectSave
                    : text.projectCreate}
              </button>
              <button
                type="button"
                onClick={closeProjectEditor}
                disabled={projectPending}
              >
                {text.projectCancel}
              </button>
            </div>
          </form>
        ) : null}
      </dialog>
      <dialog
        ref={contributionDialogRef}
        className={`${styles.dialog} ${styles.dialogTall} ${styles.dialogWide}`}
        onClose={() => setContributionEditor(null)}
      >
        {contributionEditor ? (
          <form
            className={styles.dialogForm}
            onSubmit={handleContributionSubmit}
          >
            <h3>
              {contributionEditor.id
                ? text.editContribution
                : text.addContribution}
            </h3>

            <label className={styles.field}>
              <span>{text.contributionProjectUrl}</span>
              <input
                type="url"
                value={contributionProject}
                onChange={(event) => setContributionProject(event.target.value)}
                placeholder="https://..."
              />
            </label>

            <label className={styles.field}>
              <span>{text.contributionPullRequestUrl}</span>
              <input
                type="url"
                value={contributionPullRequest}
                onChange={(event) =>
                  setContributionPullRequest(event.target.value)
                }
                placeholder="https://..."
              />
            </label>

            {LANGUAGES.map((target) => (
              <fieldset
                key={target}
                className={`${styles.field} ${styles.translationsField}`}
              >
                <legend>{`${text.contributionTranslations} ${target}`}</legend>
                <label className={styles.field}>
                  <span>{text.contributionTitle}</span>
                  <input
                    maxLength={255}
                    value={contributionTitles[target]}
                    onChange={(event) =>
                      setContributionTitles((current) => ({
                        ...current,
                        [target]: event.target.value,
                      }))
                    }
                  />
                </label>
                <label className={styles.field}>
                  <span>{text.contributionDescription}</span>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={contributionDescriptions[target]}
                    onChange={(event) =>
                      setContributionDescriptions((current) => ({
                        ...current,
                        [target]: event.target.value,
                      }))
                    }
                  />
                </label>
              </fieldset>
            ))}

            {contributionError ? (
              <p className={styles.error} role="alert">
                {contributionError}
              </p>
            ) : null}

            <div className={styles.actions}>
              <button type="submit" disabled={contributionPending}>
                {contributionPending
                  ? text.contributionSaving
                  : contributionEditor.id
                    ? text.contributionSave
                    : text.contributionCreate}
              </button>
              <button
                type="button"
                onClick={closeContributionEditor}
                disabled={contributionPending}
              >
                {text.contributionCancel}
              </button>
            </div>
          </form>
        ) : null}
      </dialog>

      <dialog
        ref={articleDialogRef}
        className={`${styles.dialog} ${styles.dialogTall} ${styles.dialogSquare}`}
        onClose={handleArticleDialogClose}
      >
        {articleEditor ? (
          <form className={styles.dialogForm} onSubmit={handleArticleSubmit}>
            <div className={styles.articleEditorHeader}>
              <h3>{articleEditor.id ? text.editArticle : text.addArticle}</h3>
              <div className={styles.actions}>
                <button type="submit" disabled={savingArticle}>
                  {savingArticle
                    ? text.articleSaving
                    : articleEditor.id
                      ? text.articleSave
                      : text.articleCreate}
                </button>
                <button
                  type="button"
                  onClick={closeArticleEditor}
                  disabled={savingArticle}
                >
                  {text.articleCancel}
                </button>
              </div>
            </div>

            <div className={styles.articleEditorLayout}>
              <div className={styles.articleEditorFields}>
                <label className={styles.field}>
                  <span>
                    {articleEditor.id
                      ? text.articleReplaceImage
                      : text.articleImage}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleArticleFile}
                  />
                  <span className={styles.hint}>{text.articleImageHint}</span>
                </label>

                {articleFileUrl || articleImage ? (
                  <img
                    className={styles.experienceImage}
                    src={articleFileUrl ?? articleImage ?? undefined}
                    alt={text.articleImage}
                  />
                ) : null}

                <label className={styles.field}>
                  <span>{text.articleParent}</span>
                  <select
                    value={articleParentId ?? ""}
                    onChange={(event) =>
                      setArticleParentId(event.target.value || null)
                    }
                  >
                    <option value="">{text.articleParentNone}</option>
                    {articles
                      .filter((candidate) => candidate.id !== articleEditor.id)
                      .map((candidate) => (
                        <option key={candidate.id} value={candidate.id}>
                          {candidate.translation.title}
                        </option>
                      ))}
                  </select>
                </label>

                {tags.length > 0 ? (
                  <fieldset className={`${styles.field} ${styles.tagField}`}>
                    <legend>{text.projectTags}</legend>
                    <div className={styles.tagPicker}>
                      {tags.map((tag) => (
                        <label
                          key={tag.id}
                          className={
                            articleTagIds.includes(tag.id)
                              ? `${styles.tagChip} ${styles.tagChipSelected}`
                              : styles.tagChip
                          }
                        >
                          <input
                            type="checkbox"
                            checked={articleTagIds.includes(tag.id)}
                            onChange={() => toggleArticleTag(tag.id)}
                          />
                          <span>{tag.name}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ) : null}

                {LANGUAGES.map((target) => (
                  <fieldset
                    key={target}
                    className={`${styles.field} ${styles.translationsField}`}
                  >
                    <legend>{`${text.articleTranslations} ${target}`}</legend>
                    <label className={styles.field}>
                      <span>{text.articleTitle}</span>
                      <input
                        maxLength={100}
                        value={articleEditor.values[target].title}
                        onChange={(event) =>
                          setArticleValue(target, "title", event.target.value)
                        }
                      />
                    </label>
                    <label className={styles.field}>
                      <span>{text.articleDescription}</span>
                      <textarea
                        rows={3}
                        maxLength={500}
                        value={articleEditor.values[target].description}
                        onChange={(event) =>
                          setArticleValue(
                            target,
                            "description",
                            event.target.value,
                          )
                        }
                      />
                    </label>
                    <label className={styles.field}>
                      <span>{text.articleBody}</span>
                      <textarea
                        rows={8}
                        placeholder={text.articleBodyPlaceholder}
                        value={articleEditor.values[target].body}
                        onChange={(event) =>
                          setArticleValue(target, "body", event.target.value)
                        }
                      />
                    </label>
                  </fieldset>
                ))}
              </div>

              <div className={styles.articleEditorPreview}>
                {LANGUAGES.map((target) => (
                  <section key={target} className={styles.articlePreviewBlock}>
                    <span className={styles.articlePreviewTitle}>
                      {`${text.articlePreview} ${target}`}
                    </span>
                    <Suspense fallback={null}>
                      <Markdown source={articleEditor.values[target].body} />
                    </Suspense>
                  </section>
                ))}
              </div>
            </div>

            {articleError ? (
              <p className={styles.error} role="alert">
                {articleError}
              </p>
            ) : null}
          </form>
        ) : null}
      </dialog>

      <dialog
        ref={certificationDialogRef}
        className={`${styles.dialog} ${styles.dialogTall} ${styles.dialogSquare}`}
        onClose={handleCertificationDialogClose}
      >
        {certificationEditor ? (
          <form
            className={styles.dialogForm}
            onSubmit={handleCertificationSubmit}
          >
            <div className={styles.articleEditorHeader}>
              <h3>
                {certificationEditor.id
                  ? text.editCertification
                  : text.addCertification}
              </h3>
              <div className={styles.actions}>
                <button type="submit" disabled={savingCertification}>
                  {savingCertification
                    ? text.certificationSaving
                    : certificationEditor.id
                      ? text.certificationSave
                      : text.certificationCreate}
                </button>
                <button
                  type="button"
                  onClick={closeCertificationEditor}
                  disabled={savingCertification}
                >
                  {text.certificationCancel}
                </button>
              </div>
            </div>

            <div className={styles.articleEditorFields}>
              <label className={styles.field}>
                <span>
                  {certificationEditor.id
                    ? text.certificationReplaceDocument
                    : text.certificationDocument}
                </span>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(event) =>
                    setCertificationFile(event.target.files?.[0] ?? null)
                  }
                />
                <span className={styles.hint}>
                  {text.certificationDocumentHint}
                </span>
                {certificationEditor.documentUrl ? (
                  <a
                    className={styles.experienceLink}
                    href={certificationEditor.documentUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {text.certificationOpenDocument}
                  </a>
                ) : null}
              </label>

              {LANGUAGES.map((target) => (
                <fieldset
                  key={target}
                  className={`${styles.field} ${styles.tagField}`}
                >
                  <legend>
                    {`${text.certificationTranslations} ${target}`}
                  </legend>
                  <label className={styles.field}>
                    <span>{text.certificationTitle}</span>
                    <input
                      type="text"
                      maxLength={150}
                      value={certificationEditor.values[target].title}
                      onChange={(event) =>
                        setCertificationValue(
                          target,
                          "title",
                          event.target.value,
                        )
                      }
                    />
                  </label>
                  <label className={styles.field}>
                    <span>{text.certificationDescription}</span>
                    <textarea
                      rows={4}
                      maxLength={1000}
                      value={certificationEditor.values[target].description}
                      onChange={(event) =>
                        setCertificationValue(
                          target,
                          "description",
                          event.target.value,
                        )
                      }
                    />
                  </label>
                </fieldset>
              ))}
            </div>

            {certificationError ? (
              <p className={styles.error} role="alert">
                {certificationError}
              </p>
            ) : null}
          </form>
        ) : null}
      </dialog>
    </PageLayout>
  );
}
