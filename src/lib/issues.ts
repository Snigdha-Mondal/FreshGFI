export const languages = ["All", "TypeScript", "JavaScript", "Python", "Java", "Go", "Rust", "C++", "C#", "Ruby", "PHP", "Swift", "Kotlin"] as const;

export type Filters = {
  repo: string;
  language: string;
  age: number;
  comments: number;
  excludePR: boolean;
  unassigned: boolean;
};

export const defaults: Filters = { repo: "", language: "All", age: 90, comments: 5, excludePR: true, unassigned: true };
export const repoPattern = /^[a-zA-Z0-9][a-zA-Z0-9-]*\/[a-zA-Z0-9_.-]+$/;

export function buildQuery(filters: Filters, now = new Date()) {
  const cutoff = new Date(now);
  cutoff.setUTCDate(cutoff.getUTCDate() - filters.age);
  return [
    'is:issue', 'is:open', 'label:"good first issue"',
    `created:>=${cutoff.toISOString().slice(0, 10)}`,
    `comments:<=${filters.comments}`,
    filters.repo.trim() && `repo:${filters.repo.trim()}`,
    filters.language !== "All" && `language:${filters.language}`,
    filters.excludePR && "-linked:pr",
    filters.unassigned && "no:assignee",
  ].filter(Boolean).join(" ");
}

export type Issue = {
  id: number;
  number: number;
  title: string;
  url: string;
  repo: string;
  language: string | null;
  createdAt: string;
  comments: number;
  labels: { name: string; color: string }[];
};

export function ageInDays(date: string, now = Date.now()) {
  return Math.max(0, Math.floor((now - new Date(date).getTime()) / 86400000));
}

export function competition(issue: Pick<Issue, "createdAt" | "comments">) {
  const age = ageInDays(issue.createdAt);
  if (age <= 7 && issue.comments <= 1) return "Fresh & Quiet";
  if (age <= 30 && issue.comments <= 3) return "Claimable";
  if (issue.comments > 3) return "Competitive";
  return "Open";
}
