import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Clock, Tag, ExternalLink, Info } from "lucide-react";
import Image from "next/image";
import { PageLecture } from "@/components/legal/PageConfiance";
import { ArticleCarousel } from "@/components/articles/ArticleCarousel";
import { ArticleBody } from "@/components/articles/ArticleBody";
import { ARTICLES, getArticleBySlug, getArticlesByTheme } from "@/data/articles";
import { jsonLdString } from "@/lib/schema";
import { JsonLd } from "@/components/seo/Elements";
import { DOSSIERS_CONFLITS, lireDossier } from "@/data/dossiers/registre";
import { DossierConflit } from "@/components/dossiers/DossierConflit";
import { metaDossier } from "@/components/dossiers/seo";
import { metaUne, pageUne, slugsUne } from "@/articles/une/registre";

import { SITE_URL as siteUrl } from "@/lib/site";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const slugs = [...DOSSIERS_CONFLITS.map((a) => a.versions.fr.slug), ...slugsUne(), ...ARTICLES.map((a) => a.slug)];
  return [...new Set(slugs)].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const dossier = lireDossier(slug, "fr");
  if (dossier) return metaDossier(dossier, "fr");
  const une = metaUne(slug);
  if (une) return une;
  const article = getArticleBySlug(slug);
  if (!article) return { title: "Article not found" };

  return {
    title: article.title,
    description: article.excerpt,
    keywords: article.tags,
    openGraph: {
      url: `${siteUrl}/articles/${slug}`,
      title: `${article.title} | Datlas`,
      description: article.excerpt,
      type: "article",
      publishedTime: article.publishedAt,
      tags: article.tags,
      images: article.heroImage ? [{ url: article.heroImage }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.excerpt,
    },
    alternates: {
      canonical: `/articles/${slug}`,
    },
  };
}

function formatDate(iso: string, locale: string) {
  return new Date(iso).toLocaleDateString(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

const THEME_MAP: Record<string, { label: string; backHref: string; locale: string }> = {
  economy:   { label: "Économie",  backHref: "/economie",   locale: "fr-FR" },
  epidemics: { label: "Épidémies", backHref: "/demographie", locale: "fr-FR" },
  empires:   { label: "Empires",   backHref: "/",   locale: "en-US" },
};

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const dossier = lireDossier(slug, "fr");
  if (dossier) return <DossierConflit entree={dossier} langue="fr" />;
  /* Les articles à la une passent avant les lectures plus anciennes. */
  const une = pageUne(slug);
  if (une) {
    const { Page, schema } = une;
    return (
      <>
        <JsonLd data={schema as object[]} />
        <Page />
      </>
    );
  }
  const article = getArticleBySlug(slug);
  if (!article) notFound();

  const themeConfig = THEME_MAP[article.theme] ?? { label: article.theme, backHref: "/", locale: "en-US" };

  /* L'ancien article sur la dette française redirige vers l'article long : il ne figure plus parmi les lectures liées. */
  const related = getArticlesByTheme(article.theme)
    .filter((a) => a.slug !== slug && a.slug !== "dette-publique-france-2025-enjeux");

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.excerpt,
    datePublished: article.publishedAt,
    dateModified: article.publishedAt,
    image: article.heroImage,
    author: { "@type": "Organization", name: "Datlas", url: siteUrl },
    publisher: { "@type": "Organization", name: "Datlas", url: siteUrl },
    keywords: article.tags.join(", "),
    url: `${siteUrl}/articles/${slug}`,
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: `${siteUrl}/` },
      { "@type": "ListItem", position: 2, name: themeConfig.label, item: `${siteUrl}${themeConfig.backHref}` },
      { "@type": "ListItem", position: 3, name: article.title, item: `${siteUrl}/articles/${slug}` },
    ],
  };

  return (
    <PageLecture>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(articleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbSchema) }} />

      {/* Hero image */}
      {article.heroImage && (
        <div className="relative w-full overflow-hidden" style={{ height: "380px" }}>
            <Image
            src={article.heroImage}
            alt={article.heroCaption ?? article.title}
            fill
            priority
            sizes="100vw"
            className="object-cover"
            style={{ filter: "brightness(0.55)" }}
          />
          {/* Title overlay */}
          <div
            className="absolute bottom-0 left-0 right-0 px-6 pb-8 pt-16"
            style={{
              background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, transparent 100%)",
            }}
          >
            <div className="max-w-3xl mx-auto">
              <div className="flex items-center gap-3 mb-3">
                <span
                  className="text-xs font-bold px-2.5 py-1 rounded-full uppercase tracking-widest"
                  style={{ background: "var(--accent)", color: "#000" }}
                >
                  {themeConfig.label}
                </span>
                <span className="flex items-center gap-1 text-xs" style={{ color: "rgba(255,255,255,0.7)" }}>
                  <Clock size={11} />
                  {article.readingTime} min
                </span>
              </div>
              <h1
                className="font-black leading-tight"
                style={{ color: "#fff", fontSize: "clamp(1.4rem, 3vw, 2.1rem)", letterSpacing: "-0.02em", textShadow: "0 2px 12px rgba(0,0,0,0.6)" }}
              >
                {article.title}
              </h1>
            </div>
          </div>
        </div>
      )}

      {/* Ad + Article layout */}
      <div className="flex justify-center gap-6">

        {/* Article content column */}
        <div className="w-full min-w-0" style={{ maxWidth: "48rem" }}>

      <article className="px-6 py-10">
        {/* Back link */}
        <Link
          href={themeConfig.backHref}
          className="btn-ghost px-0 mb-6 inline-flex gap-1.5 text-sm"
          style={{ color: "var(--ink-3)" }}
        >
          <ArrowLeft size={15} />
          Retour à la carte {themeConfig.label}
        </Link>

        {/* Header (shown when no hero image) */}
        {!article.heroImage && (
          <header className="mb-10">
            <div className="flex items-center gap-3 mb-4">
              <span className="accent-badge capitalize">{themeConfig.label}</span>
              <span className="flex items-center gap-1 text-caption" style={{ color: "var(--ink-4)" }}>
                <Clock size={11} />
                {article.readingTime} min
              </span>
            </div>
            <h1
              className="text-heading-1 mb-4"
              style={{ color: "var(--ink)", fontSize: "2rem", letterSpacing: "-0.025em" }}
            >
              {article.title}
            </h1>
            <p className="text-body" style={{ fontSize: "1.0625rem", color: "var(--ink-2)" }}>
              {article.excerpt}
            </p>
          </header>
        )}

        {/* Byline */}
        <div
          className="flex items-center justify-between gap-4 py-4 mb-8"
          style={{ borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)" }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black"
              style={{ background: "var(--accent)", color: "#000" }}
            >
              T
            </div>
            <div>
              <p className="text-xs font-semibold" style={{ color: "var(--ink)" }}>
                Datlas
              </p>
              <p className="text-xs" style={{ color: "var(--ink-4)" }}>
                {formatDate(article.publishedAt, themeConfig.locale)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 text-xs" style={{ color: "var(--ink-4)" }}>
              <Clock size={11} />
              {article.readingTime} min de lecture
            </span>
            <span
              className="flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full"
              style={{ background: "rgba(57,255,136,0.12)", color: "#0D7A40", border: "1px solid rgba(57,255,136,0.3)" }}
              title="Contenu synthétisé par IA à partir de sources vérifiées · Conformité EU AI Act"
            >
              <Info size={9} />
              Synthèse IA
            </span>
          </div>
        </div>

        {/* Hero caption */}
        {article.heroCaption && article.heroImage && (
          <p className="text-xs italic mb-6 -mt-2" style={{ color: "var(--ink-4)" }}>
            {article.heroCaption}
          </p>
        )}

        {/* Article body, rich content or excerpt fallback */}
        {article.body ? (
          <ArticleBody sections={article.body} />
        ) : (
          <div className="space-y-6">
            <p
              className="text-base leading-relaxed"
              style={{ fontSize: "1.0625rem", color: "var(--ink-2)", lineHeight: "1.8" }}
            >
              {article.excerpt}
            </p>
            <div
              className="p-6 rounded-2xl"
              style={{ border: "1px solid rgba(57,255,136,0.25)", background: "var(--accent-dim)" }}
            >
              <p className="text-small font-semibold mb-1" style={{ color: "#0D7A40" }}>
                Explorer les données
              </p>
              <p className="text-small mb-3">
                Retrouvez les données liées à cet article sur notre carte interactive.
              </p>
              <Link href={themeConfig.backHref} className="btn-primary text-xs">
                Ouvrir la carte
              </Link>
            </div>
          </div>
        )}

        {/* CTA to map */}
        <div
          className="mt-10 p-6 rounded-2xl"
          style={{ background: "var(--accent-dim)", border: "1px solid rgba(57,255,136,0.25)" }}
        >
          <p className="text-small font-semibold mb-1" style={{ color: "#0D7A40" }}>
            Explorer les données interactives
          </p>
          <p className="text-small mb-3" style={{ color: "var(--ink-2)" }}>
            Visualisez les données présentées dans cet article sur notre carte mondiale interactive.
          </p>
          <Link href={themeConfig.backHref} className="btn-primary text-xs">
            Ouvrir la carte →
          </Link>
        </div>

        {/* Tags */}
        <div
          className="flex flex-wrap gap-2 pt-6 mt-6"
          style={{ borderTop: "1px solid var(--border)" }}
        >
          <Tag size={12} style={{ color: "var(--ink-4)", marginTop: "2px" }} />
          {article.tags.map((tag) => (
            <span key={tag} className="tag">
              {tag}
            </span>
          ))}
        </div>

        {/* AI Disclosure + Sources, EU AI Act compliance */}
        <div
          className="mt-8 p-5 rounded-2xl"
          style={{ background: "var(--surface-2)", border: "1px solid var(--border)" }}
        >
          <div className="flex items-start gap-3 mb-4">
            <span
              className="flex-shrink-0 flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full"
              style={{ background: "rgba(57,255,136,0.15)", color: "#0D7A40", border: "1px solid rgba(57,255,136,0.4)" }}
            >
              <Info size={10} />
              EU AI Act
            </span>
            <p className="text-xs leading-relaxed" style={{ color: "var(--ink-3)" }}>
              Cet article est une <strong>synthèse éditoriale assistée par IA</strong>, construite à partir de sources médiatiques mondiales vérifiées. Son objectif est d'offrir une vision impartiale, multi-perspectives et actualisée. Les données chiffrées proviennent d'institutions internationales reconnues (FMI, OMS, Banque mondiale, etc.).{" "}
              <Link href="/methodologie" className="underline underline-offset-2" style={{ color: "var(--ink-2)" }}>
                Voir notre méthodologie →
              </Link>
            </p>
          </div>

          {article.sources && article.sources.length > 0 && (
            <>
              <p className="text-xs font-semibold mb-3" style={{ color: "var(--ink-2)" }}>
                Sources citées dans cet article
              </p>
              <ol className="space-y-1.5">
                {article.sources.map((src, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs" style={{ color: "var(--ink-3)" }}>
                    <span
                      className="flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center font-bold text-[0.6rem]"
                      style={{ background: "var(--border)", color: "var(--ink-2)" }}
                    >
                      {i + 1}
                    </span>
                    <span>
                      {src.url ? (
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:underline inline-flex items-center gap-1"
                          style={{ color: "var(--ink-2)" }}
                        >
                          {src.title}
                          <ExternalLink size={9} />
                        </a>
                      ) : (
                        <span style={{ color: "var(--ink-2)" }}>{src.title}</span>
                      )}
                      {(src.outlet || src.year) && (
                        <span style={{ color: "var(--ink-4)" }}>
                          {" · "}
                          {[src.outlet, src.year].filter(Boolean).join(", ")}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      </article>

        </div>{/* end article content column */}
      </div>{/* end ad + article layout */}

      {/* Related articles */}
      {related.length > 0 && (
        <div className="border-t" style={{ borderColor: "var(--border)" }}>
          <div className="max-w-3xl mx-auto px-6 py-8">
            <ArticleCarousel
              articles={related}
              title={article.theme === "empires" ? "Related analysis" : "À lire aussi"}
              subtitle={
                article.theme === "economy"
                  ? "Autres analyses économiques et données mondiales."
                  : article.theme === "epidemics"
                  ? "Autres analyses sur les épidémies et la santé mondiale."
                  : "More editorial analysis on the empires theme."
              }
            />
          </div>
        </div>
      )}
    </PageLecture>
  );
}
