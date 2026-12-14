import path from "node:path";
import type { MetadataRoute } from "next";
import {
  getAllPostSummaries,
  parsePostDate,
  SUPPORTED_LOCALES,
} from "@unpack/blog-core";
import { brandConfig } from "../../brand.config";
import { getCategorySlugsWithPosts } from "../lib/categories";

// 정적 생성. 예약 글 공개는 daily-redeploy(매일 09:10 KST 재빌드)가 맡는다.

type ChangeFreq = NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;

const STATIC_PATHS: {
  path: string;
  priority: number;
  changeFrequency: ChangeFreq;
}[] = [
  { path: "/", priority: 1.0, changeFrequency: "weekly" },
  { path: "/blog", priority: 0.9, changeFrequency: "weekly" },
  { path: "/about", priority: 0.6, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "monthly" },
  { path: "/disclaimer", priority: 0.3, changeFrequency: "monthly" },
  { path: "/terms", priority: 0.3, changeFrequency: "monthly" },
];

function buildLanguageMap(
  base: string,
  pathSuffix: string,
): Record<string, string> {
  return Object.fromEntries(
    SUPPORTED_LOCALES.map((l) => [
      l,
      `${base}/${l}${pathSuffix === "/" ? "" : pathSuffix}`,
    ]),
  );
}

export default function sitemap(): MetadataRoute.Sitemap {
  const configUrl = brandConfig.url;
  const base = (
    configUrl.includes("localhost") ? "https://aigrit.dev" : configUrl
  ).replace(/\/+$/, "");
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  for (const locale of SUPPORTED_LOCALES) {
    for (const s of STATIC_PATHS) {
      entries.push({
        url: `${base}/${locale}${s.path === "/" ? "" : s.path}`,
        lastModified: now,
        changeFrequency: s.changeFrequency,
        priority: s.priority,
        alternates: { languages: buildLanguageMap(base, s.path) },
      });
    }
  }

  const postsByLocale = new Map<string, ReturnType<typeof getAllPostSummaries>>();
  for (const locale of SUPPORTED_LOCALES) {
    const CONTENT_DIR = path.join(process.cwd(), "content/posts", locale);
    postsByLocale.set(locale, getAllPostSummaries(CONTENT_DIR, { brand: "aigrit" }));
  }
  const slugsByLocale = new Map<string, Set<string>>(
    Array.from(postsByLocale.entries()).map(([l, ps]) => [
      l,
      new Set(ps.map((p) => p.frontmatter.slug)),
    ]),
  );

  for (const locale of SUPPORTED_LOCALES) {
    for (const p of postsByLocale.get(locale) ?? []) {
      const languages: Record<string, string> = {};
      for (const l of SUPPORTED_LOCALES) {
        if (slugsByLocale.get(l)?.has(p.frontmatter.slug)) {
          languages[l] = `${base}/${l}/blog/${p.frontmatter.slug}`;
        }
      }
      entries.push({
        url: `${base}/${locale}/blog/${p.frontmatter.slug}`,
        lastModified: parsePostDate(p.frontmatter.updated ?? p.frontmatter.date),
        changeFrequency: "monthly",
        priority: 0.8,
        alternates: { languages },
      });
    }
  }

  // 카테고리: 해당 locale 에 발행 글이 있는 것만 노출한다.
  // (빈 카테고리 = 404, 통합된 옛 slug = redirect → 둘 다 sitemap 에 넣으면 GSC 오류)
  const categoriesByLocale = new Map<string, Set<string>>(
    SUPPORTED_LOCALES.map((l) => [l, getCategorySlugsWithPosts(l)]),
  );
  for (const locale of SUPPORTED_LOCALES) {
    for (const catSlug of categoriesByLocale.get(locale) ?? []) {
      const languages: Record<string, string> = {};
      for (const l of SUPPORTED_LOCALES) {
        if (categoriesByLocale.get(l)?.has(catSlug)) {
          languages[l] = `${base}/${l}/category/${catSlug}`;
        }
      }
      entries.push({
        url: `${base}/${locale}/category/${catSlug}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.7,
        alternates: { languages },
      });
    }
  }

  return entries;
}
