import { NextRequest, NextResponse } from "next/server";
import { buildQuery, defaults, languages, repoPattern, type Filters, type Issue } from "@/lib/issues";

type SearchItem = {
  id: number; number: number; title: string; html_url: string; repository_url: string;
  created_at: string; comments: number; labels: Array<{ name?: string; color?: string } | string>;
};

const headers = (): Record<string, string> => ({
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "FreshGFI",
  ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
});

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const repo = (params.get("repo") ?? "").trim();
  const language = params.get("language") ?? defaults.language;
  const age = Number(params.get("age") ?? defaults.age);
  const comments = Number(params.get("comments") ?? defaults.comments);
  const page = Number(params.get("page") ?? 1);
  const excludePR = params.get("excludePR") ?? "true";
  const unassigned = params.get("unassigned") ?? "true";
  if ((repo && !repoPattern.test(repo)) || repo.length > 150 || !languages.some(l => l === language) ||
      ![7, 30, 90].includes(age) || !Number.isInteger(comments) || comments < 0 || comments > 100 ||
      !Number.isInteger(page) || page < 1 || page > 50 ||
      !["true", "false"].includes(excludePR) || !["true", "false"].includes(unassigned)) {
    return NextResponse.json({ error: "Invalid search filters. Use a repository in owner/repo format and valid filter values." }, { status: 400 });
  }
  const filters: Filters = { repo, language, age, comments, excludePR: excludePR === "true", unassigned: unassigned === "true" };
  const query = buildQuery(filters);
  const githubUrl = new URL("https://api.github.com/search/issues");
  githubUrl.search = new URLSearchParams({ q: query, sort: "created", order: "desc", per_page: "20", page: String(page) }).toString();
  try {
    const response = await fetch(githubUrl, { headers: headers(), cache: "no-store", signal: AbortSignal.timeout(15000) });
    if (response.status === 403 || response.status === 429) {
      const reset = response.headers.get("x-ratelimit-reset");
      return NextResponse.json({ error: "GitHub's search rate limit was reached. Try again later or configure GITHUB_TOKEN on the server.", code: "RATE_LIMIT", resetAt: reset ? new Date(Number(reset) * 1000).toISOString() : null }, { status: 429 });
    }
    if (!response.ok) return NextResponse.json({ error: "GitHub could not complete this search. Please try again." }, { status: 502 });
    const data: { total_count: number; incomplete_results: boolean; items: SearchItem[] } = await response.json();
    const repoUrls = [...new Set(data.items.map(item => item.repository_url))];
    const repoLanguages = new Map<string, string | null>(await Promise.all(repoUrls.map(async url => {
      try {
        const res = await fetch(url, { headers: headers(), next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
        const info = res.ok ? await res.json() : null;
        return [url, typeof info?.language === "string" ? info.language : null] as const;
      } catch { return [url, null] as const; }
    })));
    const issues: Issue[] = data.items.map(item => ({
      id: item.id, number: item.number, title: item.title, url: item.html_url,
      repo: item.repository_url.replace("https://api.github.com/repos/", ""),
      language: repoLanguages.get(item.repository_url) ?? null,
      createdAt: item.created_at, comments: item.comments,
      labels: item.labels.flatMap(label => typeof label === "string" ? [{ name: label, color: "64748b" }] : label.name ? [{ name: label.name, color: label.color ?? "64748b" }] : []),
    }));
    return NextResponse.json({ issues, total: data.total_count, query, incomplete: data.incomplete_results, hasMore: page * 20 < Math.min(data.total_count, 1000) });
  } catch {
    return NextResponse.json({ error: "Unable to reach GitHub. Check the server's connection and try again." }, { status: 502 });
  }
}
