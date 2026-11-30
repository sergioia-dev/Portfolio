import { useState } from "react";
import { Link } from "react-router-dom";
import { PageLayout } from "../../shared/components/PageLayout/PageLayout";
import type { PageLayoutProps } from "../../shared/components/PageLayout/PageLayout";
import { useOwnerArticles } from "../../shared/hooks/useArticles";
import { useOwnerTags } from "../../shared/hooks/useTags";
import { articlesText } from "./articlesText";
import styles from "./Articles.module.css";

export function Articles({
  language,
  handleLanguage,
  theme,
  handleTheme,
}: PageLayoutProps) {
  const text = articlesText[language];
  const tags = useOwnerTags();
  const [match, setMatch] = useState("");
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const { status, articles } = useOwnerArticles(language, match, selectedTagIds);
  const hasFilters = match.trim() !== "" || selectedTagIds.length > 0;

  const toggleTag = (id: string) =>
    setSelectedTagIds((current) =>
      current.includes(id)
        ? current.filter((tagId) => tagId !== id)
        : [...current, id],
    );

  const clearFilters = () => {
    setMatch("");
    setSelectedTagIds([]);
  };

  const rail = (
    <section className={styles.rail}>
      <label className={styles.searchLabel} htmlFor="articles-search">
        {text.searchLabel}
      </label>
      <input
        id="articles-search"
        className={styles.searchInput}
        type="search"
        value={match}
        placeholder={text.searchPlaceholder}
        onChange={(event) => setMatch(event.target.value)}
      />

      <div className={styles.tagsHeader}>
        <h2 className={styles.tagsTitle}>{text.tags}</h2>
        {hasFilters ? (
          <button
            type="button"
            className={styles.clearButton}
            onClick={clearFilters}
          >
            {text.clearFilters}
          </button>
        ) : null}
      </div>

      {tags.tags.length > 0 ? (
        <ul className={styles.tagList}>
          {tags.tags.map((tag) => {
            const selected = selectedTagIds.includes(tag.id);
            return (
              <li key={tag.id}>
                <button
                  type="button"
                  className={selected ? styles.tagSelected : styles.tag}
                  aria-pressed={selected}
                  onClick={() => toggleTag(tag.id)}
                >
                  {tag.name}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );

  return (
    <PageLayout
      language={language}
      handleLanguage={handleLanguage}
      theme={theme}
      handleTheme={handleTheme}
      rail={rail}
    >
      <header className={styles.header}>
        <h1 className={styles.title}>{text.title}</h1>
        <p className={styles.intro}>{text.intro}</p>
      </header>

      {status === "LOADING" ? <p className={styles.hint}>{text.loading}</p> : null}
      {status === "FAILURE" ? <p className={styles.hint}>{text.failure}</p> : null}
      {status === "SUCCESS" && articles.length === 0 ? (
        <p className={styles.hint}>{text.empty}</p>
      ) : null}

      <div className={styles.list}>
        {articles.map((article) => (
          <Link key={article.id} className={styles.card} to={`/articles/${article.id}`}>
            <img className={styles.image} src={article.image_url} alt="" />
            <div className={styles.cardBody}>
              <h2 className={styles.cardTitle}>{article.translation.title}</h2>
              {article.translation.description ? (
                <p className={styles.cardDescription}>
                  {article.translation.description}
                </p>
              ) : null}
              <div className={styles.cardFooter}>
                <ul className={styles.cardTags}>
                  {article.tags.map((tag) => (
                    <li key={tag.id} className={styles.cardTag}>
                      {tag.name}
                    </li>
                  ))}
                </ul>
                <span className={styles.cardDate}>
                  {text.articleUpdated}{" "}
                  {new Date(article.translation.updated_at).toLocaleDateString(
                    language.toLowerCase(),
                  )}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </PageLayout>
  );
}
