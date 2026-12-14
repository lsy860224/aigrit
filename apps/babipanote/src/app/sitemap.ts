import path from "node:path";
import type { MetadataRoute } from "next";
import { getAllPostSummaries, parsePostDate } from "@unpack/blog-core";
import { brandConfig } from "../../brand.config";

// 정적 생성. 예약 글 공개는 daily-redeploy(매일 09:10 KST 재빌드)가 맡는다.

const CONTENT_DIR = path.join(process.cwd(), "content/posts");

const STATIC_PATHS: { path: string; priority: number }[] = [
  { path: "/", priority: 1.0 },
  { path: "/blog", priority: 0.9 },
  { path: "/projects", priority: 0.6 },
  { path: "/about", priority: 0.5 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const configUrl = brandConfig.url;
  const base = (
    configUrl.includes("localhost") ? "https://babipanote.com" : configUrl
  ).replace(/\/+$/, "");
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_PATHS.map((s) => ({
    url: `${base}${s.path}`,
    lastModified: now,
    changeFrequency:
      s.path === "/" || s.path === "/blog" ? "weekly" : "monthly",
    priority: s.priority,
  }));

  const posts = getAllPostSummaries(CONTENT_DIR, { brand: "babipanote" });
  const postEntries: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${base}/blog/${p.frontmatter.slug}`,
    lastModified: parsePostDate(p.frontmatter.updated ?? p.frontmatter.date),
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [...staticEntries, ...postEntries];
}
