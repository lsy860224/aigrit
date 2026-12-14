import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@unpack/blog-core"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "cdn.jsdelivr.net" },
    ],
  },
  async redirects() {
    // 카테고리 통합 (2026-05-19) — 글 1편짜리 4개 카테고리 → 3개로 흡수.
    // 기존 URL 신뢰성 유지 위해 영구 redirect 처리.
    return [
      // 언어 없는 주소 → /ko (예전 src/proxy.ts 대체: 함수 실행 없이 라우팅 단계에서 처리)
      { source: "/", destination: "/ko", permanent: true },
      { source: "/blog", destination: "/ko/blog", permanent: true },
      { source: "/blog/:slug", destination: "/ko/blog/:slug", permanent: true },
      { source: "/category/:slug", destination: "/ko/category/:slug", permanent: true },
      { source: "/about", destination: "/ko/about", permanent: true },
      { source: "/privacy", destination: "/ko/privacy", permanent: true },
      { source: "/disclaimer", destination: "/ko/disclaimer", permanent: true },
      { source: "/terms", destination: "/ko/terms", permanent: true },
      { source: "/:locale/category/llm", destination: "/:locale/category/ai-tools", permanent: true },
      { source: "/:locale/category/ai-search", destination: "/:locale/category/ai-tools", permanent: true },
      { source: "/:locale/category/coding-tools", destination: "/:locale/category/ai-coding", permanent: true },
      { source: "/:locale/category/productivity", destination: "/:locale/category/automation", permanent: true },
      // 2026-10-20 — "AI 도구"(자동 slug "ai") → AI 도구 비교, EN "Announcement" slug 를 KO 와 같은 notice 로 통일
      { source: "/:locale/category/ai", destination: "/:locale/category/ai-tools", permanent: true },
      { source: "/:locale/category/announcement", destination: "/:locale/category/notice", permanent: true },
    ];
  },
};

export default nextConfig;
