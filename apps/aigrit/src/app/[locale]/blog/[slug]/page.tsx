import path from "node:path";
import { notFound } from "next/navigation";
import { draftMode } from "next/headers";
import type { Metadata } from "next";
import {
  PostHeader,
  PostRenderer,
  buildMetadata,
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildReviewJsonLd,
  getAllPostSlugs,
  getAllPostSummaries,
  getPostBySlug,
  defaultMdxComponents,
  AdInArticle,
  Comments,
  RelatedPosts,
  TableOfContents,
  extractHeadings,
  toIsoDatetime,
  SUPPORTED_LOCALES,
  toOgLocale,
  toBcp47,
} from "@unpack/blog-core";
import { brandConfig, getLocalizedBrand } from "../../../../../brand.config";

function contentDirFor(locale: string) {
  return path.join(process.cwd(), "content/posts", locale);
}

interface Params {
  locale: string;
  slug: string;
}

// 정적 생성. 예약 글 공개는 daily-redeploy(매일 09:10 KST 재빌드)가 맡는다.

/** 목록에 없는 slug 는 함수 실행 없이 정적 404. */
export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  const params: Params[] = [];
  for (const locale of SUPPORTED_LOCALES) {
    // 예약 글도 미리 만들어 둔다: 발행 전에는 정적 404, Draft Mode 미리보기는 그대로 동작.
    for (const slug of getAllPostSlugs(contentDirFor(locale), {
      brand: "aigrit",
      includeFuture: true,
    })) {
      params.push({ locale, slug });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const { isEnabled: preview } = await draftMode();
  const post = getPostBySlug(contentDirFor(locale), slug, {
    brand: "aigrit",
    includeFuture: preview,
  });
  if (!post) return {};
  const localized = getLocalizedBrand(locale);

  const hrefLangs: Record<string, string> = {};
  for (const l of SUPPORTED_LOCALES) {
    const translatedSlugs = getAllPostSlugs(contentDirFor(l), { brand: "aigrit" });
    if (translatedSlugs.includes(post.frontmatter.slug)) {
      hrefLangs[l] = `/${l}/blog/${post.frontmatter.slug}`;
    }
  }
  hrefLangs["x-default"] = hrefLangs.ko ?? hrefLangs[locale];

  return buildMetadata({
    title: post.frontmatter.title,
    description: post.frontmatter.description,
    siteName: localized.name,
    siteUrl: localized.url,
    path: `/${locale}/blog/${post.frontmatter.slug}`,
    image: post.frontmatter.thumbnail,
    type: "article",
    publishedTime: toIsoDatetime(post.frontmatter.date),
    tags: post.frontmatter.tags,
    locale: toOgLocale(locale),
    hrefLangs,
  });
}

export default async function PostPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { locale, slug } = await params;
  const { isEnabled: preview } = await draftMode();
  const dir = contentDirFor(locale);
  const post = getPostBySlug(dir, slug, {
    brand: "aigrit",
    includeFuture: preview,
  });
  if (!post) notFound();

  const allPosts = getAllPostSummaries(dir, { brand: "aigrit" });
  const headings = extractHeadings(post.content);
  const localized = getLocalizedBrand(locale);
  const bcp47 = toBcp47(locale);

  const articleJsonLd = buildArticleJsonLd({
    title: post.frontmatter.title,
    description: post.frontmatter.description,
    siteName: localized.name,
    siteUrl: localized.url,
    path: `/${locale}/blog/${post.frontmatter.slug}`,
    image: post.frontmatter.thumbnail,
    datePublished: toIsoDatetime(post.frontmatter.date),
    inLanguage: bcp47,
  });

  const reviewJsonLd = post.frontmatter.review
    ? buildReviewJsonLd({
        productName: post.frontmatter.review.productName,
        productCategory: post.frontmatter.review.productCategory,
        ratingValue: post.frontmatter.review.ratingValue,
        bestRating: post.frontmatter.review.bestRating,
        worstRating: post.frontmatter.review.worstRating,
        authorName: localized.name,
        datePublished: toIsoDatetime(post.frontmatter.date),
        url: `${localized.url}/${locale}/blog/${post.frontmatter.slug}`,
        inLanguage: bcp47,
      })
    : null;

  const faqJsonLd = buildFaqJsonLd({
    content: post.content,
    inLanguage: bcp47,
  });

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: localized.name, url: `${localized.url}/${locale}` },
    { name: locale === "en" ? "Blog" : "블로그", url: `${localized.url}/${locale}/blog` },
    { name: post.frontmatter.title, url: `${localized.url}/${locale}/blog/${post.frontmatter.slug}` },
  ]);

  const adsEnabled = brandConfig.monetization.adsense;
  const adsPubId = brandConfig.monetization.adsensePublisherId;
  const hrefBase = `/${locale}/blog`;

  return (
    <article className="mx-auto max-w-3xl px-6 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      {reviewJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(reviewJsonLd) }}
        />
      )}
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}
      {breadcrumbJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
        />
      )}

      <PostHeader post={post} locale={locale} />

      <TableOfContents headings={headings} locale={locale} />

      <div className="prose prose-neutral max-w-none dark:prose-invert prose-headings:tracking-tight prose-a:text-[var(--color-brand-primary)] prose-code:text-[var(--color-brand-primary)]">
        <PostRenderer source={post.content} components={defaultMdxComponents} />
      </div>

      <AdInArticle
        enabled={adsEnabled}
        publisherId={adsPubId}
        slot={process.env.NEXT_PUBLIC_ADSENSE_IN_ARTICLE_SLOT}
        label={locale === "en" ? "Advertisements" : "광고"}
      />

      <RelatedPosts
        allPosts={allPosts}
        currentSlug={post.frontmatter.slug}
        tags={post.frontmatter.tags}
        currentCluster={post.frontmatter.topic_cluster}
        hrefBase={hrefBase}
        locale={locale}
      />

      <Comments
        repo={brandConfig.comments.giscusRepo}
        repoId={brandConfig.comments.giscusRepoId}
        category={brandConfig.comments.giscusCategory}
        categoryId={brandConfig.comments.giscusCategoryId}
        lang={locale}
        brand="aigrit"
      />
    </article>
  );
}
