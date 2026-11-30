import { useEffect, useRef, useState } from "react";
import { PageLayout } from "../shared/components/PageLayout/PageLayout";
import type { PageLayoutProps } from "../shared/components/PageLayout/PageLayout";
import { useOwnerContributions } from "../shared/hooks/useContributions";
import { useOwnerCertifications } from "../shared/hooks/useCertifications";
import { useOwnerExperiences } from "../shared/hooks/useExperiences";
import { useOwnerProjects } from "../shared/hooks/useProjects";
import { useOwnerTags } from "../shared/hooks/useTags";
import { useUser } from "../shared/hooks/useUser";
import { useFeaturedArticles } from "../shared/hooks/useFeaturedArticles";
import { portfolioText } from "./portfolioText";
import styles from "./Portfolio.module.css";

const truncate = (value: string, max: number) =>
  value.length > max ? `${value.substring(0, max)}...` : value;

export function Portfolio({
  language,
  handleLanguage,
  theme,
  handleTheme,
}: PageLayoutProps) {
  const text = portfolioText[language];
  const { user } = useUser();
  const email = user?.information?.business_email ?? user?.email ?? null;
  const tags = useOwnerTags();
  const { experiences: experienceItems } = useOwnerExperiences(language);
  const { projects: projectItems } = useOwnerProjects(language);
  const { contributions: contributionItems } = useOwnerContributions(language);
  const { certifications: certificationItems } =
    useOwnerCertifications(language);
  const { articles: featuredArticles } = useFeaturedArticles(language);
  const [projectIndex, setProjectIndex] = useState(0);
  const [articleIndex, setArticleIndex] = useState(0);
  const activeArticle =
    featuredArticles.length > 0 ? articleIndex % featuredArticles.length : 0;
  const showSkills = tags.tags.length > 0;
  const showExperiences = experienceItems.length > 0;
  const showProjects = projectItems.length > 0;
  const showContributions = contributionItems.length > 0;
  const showWork = showProjects || showContributions;
  const showCertifications = certificationItems.length > 0;

  useEffect(() => {
    if (featuredArticles.length < 2) return;
    const timer = window.setInterval(() => {
      setArticleIndex((prev) => (prev + 1) % featuredArticles.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [featuredArticles.length]);

  const contributionsScroller = useRef<HTMLDivElement>(null);

  const scrollContributions = (direction: 1 | -1) => {
    const scroller = contributionsScroller.current;
    if (scroller === null) return;

    const cards = scroller.querySelectorAll("article");
    const cardStep =
      cards.length > 1 ? cards[1].offsetTop - cards[0].offsetTop : 0;

    scroller.scrollBy({
      top: direction * (cardStep * 2 || scroller.clientHeight),
      behavior: "smooth",
    });
  };

  const scrollCarousel = (direction: 1 | -1) => {
    setProjectIndex((current) => {
      if (projectItems.length === 0) return 0;
      return (current + direction + projectItems.length) % projectItems.length;
    });
  };

  return (
    <PageLayout
      language={language}
      handleLanguage={handleLanguage}
      theme={theme}
      handleTheme={handleTheme}
    >
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <h1 className={styles.greeting}>{text.greeting}</h1>
          <h2 className={styles.question}>{text.question}</h2>
          <p className={styles.intro}>{text.intro}</p>
          <div className={styles.cta}>
            <button type="button" className={styles.primary}>
              {text.projectsCta}
            </button>
            {email === null ? (
              <button type="button" className={styles.secondary}>
                {text.contactCta}
              </button>
            ) : (
              <a className={styles.secondary} href={`mailto:${email}`}>
                {text.contactCta}
              </a>
            )}
          </div>
        </div>

        {featuredArticles.length > 0 && (
          <div
            className={styles.heroArticles}
            aria-labelledby="featured-articles-title"
          >
            <h2 id="featured-articles-title" className={styles.featuredTitle}>
              {text.suggestedArticles}
            </h2>
            <div className={styles.articlesContainer}>
              {featuredArticles.length > 1 && (
                <button
                  type="button"
                  className={`${styles.articlesNav} ${styles.articlesNavPrev}`}
                  onClick={() =>
                    setArticleIndex(
                      (prev) =>
                        (prev - 1 + featuredArticles.length) %
                        featuredArticles.length,
                    )
                  }
                  aria-label={`${text.suggestedArticles} ${activeArticle}`}
                >
                  ←
                </button>
              )}
              <div className={styles.articlesTrack}>
                {featuredArticles.map((article, index) => (
                  <article
                    key={article.id}
                    className={styles.articleCard}
                    style={{
                      opacity: index === activeArticle ? 1 : 0,
                      visibility:
                        index === activeArticle ? "visible" : "hidden",
                      transform:
                        index === activeArticle
                          ? "scale(1)"
                          : `scale(0.8) translateX(${(index - activeArticle) * 20}px)`,
                    }}
                  >
                    <img
                      className={styles.articleImage}
                      src={article.image_url}
                      alt=""
                    />
                    <h3 className={styles.articleTitle}>
                      {article.translation.title}
                    </h3>
                    <p className={styles.articleDescription}>
                      {truncate(article.translation.description, 80)}
                    </p>
                    <div className={styles.articleTags}>
                      {article.tags.slice(0, 3).map((tag) => (
                        <span key={tag.id} className={styles.articleTag}>
                          {tag.name}
                        </span>
                      ))}
                    </div>
                    <a
                      className={styles.articleLink}
                      href={`/articles/${article.id}`}
                      target="_blank"
                      rel="noreferrer"
                      tabIndex={index === activeArticle ? 0 : -1}
                    >
                      {text.readArticle}
                    </a>
                  </article>
                ))}
              </div>
              {featuredArticles.length > 1 && (
                <button
                  type="button"
                  className={`${styles.articlesNav} ${styles.articlesNavNext}`}
                  onClick={() =>
                    setArticleIndex(
                      (prev) => (prev + 1) % featuredArticles.length,
                    )
                  }
                  aria-label={`${text.suggestedArticles} ${activeArticle + 2}`}
                >
                  →
                </button>
              )}
            </div>
            <div className={styles.articlesDots}>
              {featuredArticles.map((article, index) => (
                <button
                  key={article.id}
                  type="button"
                  className={
                    index === activeArticle
                      ? `${styles.articleDot} ${styles.articleDotActive}`
                      : styles.articleDot
                  }
                  onClick={() => setArticleIndex(index)}
                  aria-label={`${text.suggestedArticles} ${index + 1}`}
                  aria-current={index === activeArticle}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      {showSkills && <hr className={styles.separator} />}

      {showSkills && (
        <section className={styles.skills} aria-labelledby="skills-title">
          <h2 id="skills-title" className={styles.skillsTitle}>
            {text.skills}
          </h2>
          <div className={styles.skillsGrid}>
            {tags.tags.map((tag) => {
              const content = (
                <>
                  {tag.image_url != null && (
                    <img
                      className={styles.skillIcon}
                      src={tag.image_url}
                      alt=""
                      loading="lazy"
                    />
                  )}
                  <span className={styles.skillName}>{tag.name}</span>
                </>
              );

              return tag.docs_url == null ? (
                <div key={tag.id} className={styles.skillCard}>
                  {content}
                </div>
              ) : (
                <a
                  key={tag.id}
                  className={styles.skillCard}
                  href={tag.docs_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {content}
                </a>
              );
            })}
          </div>
        </section>
      )}

      {showExperiences && <hr className={styles.separator} />}

      {showExperiences && (
        <section
          className={styles.experiences}
          aria-labelledby="experiences-title"
        >
          <h2 id="experiences-title" className={styles.skillsTitle}>
            {text.experiences}
          </h2>
          <div className={styles.experiencesGrid}>
            {experienceItems.map((experience) => (
              <article key={experience.id} className={styles.experienceCard}>
                {experience.image_url != null && (
                  <img
                    className={styles.experienceImage}
                    src={experience.image_url}
                    alt=""
                    loading="lazy"
                  />
                )}
                <h3 className={styles.experienceTitle}>
                  {experience.translation.title}
                </h3>
                <span className={styles.experiencePeriod}>
                  {experience.end_date
                    ? `${experience.start_date} — ${experience.end_date}`
                    : `${experience.start_date} — ${text.experiencePresent}`}
                </span>
                {experience.translation.description !== "" && (
                  <p className={styles.experienceDescription}>
                    {experience.translation.description}
                  </p>
                )}
                {experience.tags.length > 0 && (
                  <ul className={styles.experienceTags}>
                    {experience.tags.map((tag) => (
                      <li key={tag.id} className={styles.experienceTag}>
                        {tag.name}
                      </li>
                    ))}
                  </ul>
                )}
                {experience.website_url != null && (
                  <a
                    className={styles.experienceLink}
                    href={experience.website_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {text.experienceVisit}
                  </a>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
      {showWork && <hr className={styles.separator} />}

      {showWork && (
        <section
          className={styles.projects}
          aria-labelledby={
            showProjects ? "projects-title" : "contributions-title"
          }
        >
          <div className={styles.projectsLayout}>
            {showProjects && (
              <div className={styles.projectsLeft}>
                <h2 id="projects-title" className={styles.skillsTitle}>
                  {text.projects}
                </h2>
                <div className={styles.projectsViewport}>
                  <div
                    className={styles.projectsCarousel}
                    style={{ transform: `translateX(-${projectIndex * 100}%)` }}
                  >
                    {projectItems.map((project) => (
                      <article key={project.id} className={styles.projectCard}>
                        <h3 className={styles.projectTitle}>
                          {project.translation.title}
                        </h3>
                        {project.translation.description !== "" && (
                          <p className={styles.projectDescription}>
                            {project.translation.description}
                          </p>
                        )}
                        {project.tags.length > 0 && (
                          <ul className={styles.projectTags}>
                            {project.tags.map((tag) => (
                              <li key={tag.id} className={styles.projectTag}>
                                {tag.name}
                              </li>
                            ))}
                          </ul>
                        )}
                        <div className={styles.projectLinks}>
                          <a
                            className={styles.projectRepository}
                            href={project.repository_url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {text.projectRepository}
                          </a>
                          {project.website_url !== null && (
                            <a
                              className={styles.projectRepository}
                              href={project.website_url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {text.projectVisit}
                            </a>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
                <div className={styles.carouselControls}>
                  <button
                    type="button"
                    className={styles.carouselButton}
                    onClick={() => scrollCarousel(-1)}
                    aria-label={text.projectPrevious}
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    className={styles.carouselButton}
                    onClick={() => scrollCarousel(1)}
                    aria-label={text.projectNext}
                  >
                    →
                  </button>
                </div>
              </div>
            )}
            <div
              className={
                showProjects
                  ? styles.projectsRight
                  : `${styles.projectsRight} ${styles.projectsWide}`
              }
            >
              {showContributions && (
                <>
                  <h2 id="contributions-title" className={styles.skillsTitle}>
                    {text.contributions}
                  </h2>
                  <div
                    className={styles.contributionsScroller}
                    ref={contributionsScroller}
                  >
                    <div className={styles.contributionsList}>
                      {contributionItems.map((contribution) => (
                        <article
                          key={contribution.id}
                          className={`${styles.experienceCard} ${styles.contributionCard}`}
                        >
                          <h4 className={styles.experienceTitle}>
                            {contribution.translation.title}
                          </h4>
                          {contribution.translation.description !== "" && (
                            <p className={styles.experienceDescription}>
                              {contribution.translation.description}
                            </p>
                          )}
                          <div className={styles.projectLinks}>
                            {contribution.project_url !== null && (
                              <a
                                className={styles.projectRepository}
                                href={contribution.project_url}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {text.contributionProject}
                              </a>
                            )}
                            {contribution.pull_request_url !== null && (
                              <a
                                className={styles.projectRepository}
                                href={contribution.pull_request_url}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {text.contributionPullRequest}
                              </a>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                  <div className={styles.carouselControls}>
                    <button
                      type="button"
                      className={styles.carouselButton}
                      onClick={() => scrollContributions(-1)}
                      aria-label={text.contributionPrevious}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className={styles.carouselButton}
                      onClick={() => scrollContributions(1)}
                      aria-label={text.contributionNext}
                    >
                      ↓
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      {showCertifications && <hr className={styles.separator} />}

      {showCertifications && (
        <section
          className={styles.experiences}
          aria-labelledby="certifications-title"
        >
          <h2 id="certifications-title" className={styles.skillsTitle}>
            {text.certifications}
          </h2>
          <div className={styles.experiencesGrid}>
            {certificationItems.map((certification) => (
              <article key={certification.id} className={styles.experienceCard}>
                <h3 className={styles.experienceTitle}>
                  {certification.translation.title}
                </h3>
                {certification.translation.description !== "" && (
                  <p className={styles.experienceDescription}>
                    {certification.translation.description}
                  </p>
                )}
                <button
                  type="button"
                  className={styles.certificationButton}
                  onClick={() => {
                    window.open(
                      certification.document_url,
                      "_blank",
                      "noopener,noreferrer",
                    );
                  }}
                >
                  {text.certificationOpen}
                </button>
              </article>
            ))}
          </div>
        </section>
      )}
    </PageLayout>
  );
}
