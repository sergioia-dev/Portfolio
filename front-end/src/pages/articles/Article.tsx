import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PageLayout } from "../../shared/components/PageLayout/PageLayout";
import type { PageLayoutProps } from "../../shared/components/PageLayout/PageLayout";
import { OWNER_ID } from "../../shared/environment";
import { fetchArticle } from "../../shared/profile/articlesApi";
import type { Article as ArticleModel } from "../../shared/profile/articlesApi";
import markdownStyles from "../../shared/components/Markdown/Markdown.module.css";
import { articlesText } from "./articlesText";
import styles from "./Articles.module.css";

type Loaded =
  | { status: "SUCCESS"; article: ArticleModel }
  | { status: "NOT_FOUND" }
  | { status: "FAILURE" };

export function Article({
  language,
  handleLanguage,
  theme,
  handleTheme,
}: PageLayoutProps) {
  const { id = "" } = useParams();
  const text = articlesText[language];
  const key = `${id}|${language}`;
  const [loaded, setLoaded] = useState<(Loaded & { key: string }) | null>(null);
  const current = loaded?.key === key ? loaded : null;

  useEffect(() => {
    let active = true;

    const load = async () => {
      const result = await fetchArticle(OWNER_ID, id, language);
      if (!active) return;
      if (!result.ok) {
        setLoaded({ key, status: "FAILURE" });
        return;
      }
      setLoaded(
        result.article === null
          ? { key, status: "NOT_FOUND" }
          : { key, status: "SUCCESS", article: result.article },
      );
    };

    void load();
    return () => {
      active = false;
    };
  }, [id, language, key]);

  const article = current?.status === "SUCCESS" ? current.article : null;
  const rendered = article?.translation.rendered_html ?? "";

  return (
    <PageLayout
      language={language}
      handleLanguage={handleLanguage}
      theme={theme}
      handleTheme={handleTheme}
    >
      {current === null ? <p className={styles.hint}>{text.loading}</p> : null}
      {current?.status === "FAILURE" ? (
        <p className={styles.hint}>{text.failure}</p>
      ) : null}
      {current?.status === "NOT_FOUND" ? (
        <p className={styles.hint}>{text.notFound}</p>
      ) : null}

      {article ? (
        <article className={styles.article}>
          <header className={styles.articleHeader}>
            <h1 className={styles.title}>{article.translation.title}</h1>
            <p className={styles.articleDate}>
              {text.articleUpdated}{" "}
              {new Date(article.translation.updated_at).toLocaleDateString(
                language.toLowerCase(),
              )}
            </p>
          </header>

          {article.image_url ? (
            <img className={styles.articleImage} src={article.image_url} alt="" />
          ) : null}

          {article.translation.description ? (
            <p className={styles.intro}>{article.translation.description}</p>
          ) : null}

          <ul className={styles.cardTags}>
            {article.tags.map((tag) => (
              <li key={tag.id} className={styles.cardTag}>
                {tag.name}
              </li>
            ))}
          </ul>

          <div
            className={markdownStyles.articleBody}
            dangerouslySetInnerHTML={{ __html: rendered }}
          />
        </article>
      ) : null}

      <Link className={styles.backLink} to="/articles">
        {text.backToArticles}
      </Link>
    </PageLayout>
  );
}
