import path from "node:path";
import { notFound } from "next/navigation";
import { draftMode } from "next/headers";
import type { Metadata } from "next";
import {
  Comments,
  PostHeader,
  PostRenderer,
  RelatedPosts,
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildMetadata,
  defaultMdxComponents,
  getAllPostSlugs,
  getAllPostSummaries,
  getPostBySlug,
  toIsoDatetime,
} from "@unpack/blog-core";
import { brandConfig } from "../../../../brand.config";

const CONTENT_DIR = path.join(process.cwd(), "content/posts");

// 정적 생성. 예약 글 공개는 daily-redeploy(매일 09:10 KST 재빌드)가 맡는다.

interface Params {
  slug: string;
}

/** 목록에 없는 slug 는 함수 실행 없이 정적 404. 예약 글은 발행 전 정적 404, 미리보기는 Draft Mode. */
export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return getAllPostSlugs(CONTENT_DIR, {
    brand: "babipanote",
    includeFuture: true,
  }).map((slug) => ({
    slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { isEnabled: preview } = await draftMode();
  const post = getPostBySlug(CONTENT_DIR, slug, {
    brand: "babipanote",
    includeFuture: preview,
  });
  if (!post) return {};
  return buildMetadata({
    title: post.frontmatter.title,
    description: post.frontmatter.description,
    siteName: brandConfig.name,
    siteUrl: brandConfig.url,
    path: `/blog/${post.frontmatter.slug}`,
    image: post.frontmatter.thumbnail,
    type: "article",
    publishedTime: toIsoDatetime(post.frontmatter.date),
    tags: post.frontmatter.tags,
  });
}

export default async function PostPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const { isEnabled: preview } = await draftMode();
  const post = getPostBySlug(CONTENT_DIR, slug, {
    brand: "babipanote",
    includeFuture: preview,
  });
  if (!post) notFound();

  const allPosts = getAllPostSummaries(CONTENT_DIR, { brand: "babipanote" });

  const articleJsonLd = buildArticleJsonLd({
    title: post.frontmatter.title,
    description: post.frontmatter.description,
    siteName: brandConfig.name,
    siteUrl: brandConfig.url,
    path: `/blog/${post.frontmatter.slug}`,
    image: post.frontmatter.thumbnail,
    datePublished: toIsoDatetime(post.frontmatter.date),
    dateModified: post.frontmatter.updated
      ? toIsoDatetime(post.frontmatter.updated)
      : undefined,
    inLanguage: brandConfig.locale,
  });

  const faqJsonLd = buildFaqJsonLd({
    content: post.content,
    inLanguage: brandConfig.locale,
  });

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: brandConfig.name, url: brandConfig.url },
    { name: "Blog", url: `${brandConfig.url}/blog` },
    { name: post.frontmatter.title, url: `${brandConfig.url}/blog/${post.frontmatter.slug}` },
  ]);

  return (
    <article className="mx-auto max-w-3xl px-6 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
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
      <PostHeader post={post} />
      <div className="prose prose-neutral max-w-none dark:prose-invert">
        <PostRenderer source={post.content} components={defaultMdxComponents} />
      </div>

      <RelatedPosts
        allPosts={allPosts}
        currentSlug={post.frontmatter.slug}
        tags={post.frontmatter.tags}
        currentCluster={post.frontmatter.topic_cluster}
      />

      <Comments
        repo={brandConfig.comments.giscusRepo}
        repoId={brandConfig.comments.giscusRepoId}
        category={brandConfig.comments.giscusCategory}
        categoryId={brandConfig.comments.giscusCategoryId}
        lang="ko"
        brand="babipanote"
      />
    </article>
  );
}
