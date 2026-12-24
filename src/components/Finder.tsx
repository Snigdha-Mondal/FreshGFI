"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown, CircleAlert, CircleDot, Clipboard, Clock3, Code2, ExternalLink, Github, MessageSquare, RefreshCw, Search, SlidersHorizontal } from "lucide-react";
import { ageInDays, buildQuery, competition, defaults, languages, repoPattern, type Filters, type Issue } from "@/lib/issues";

function BrandMark() {
  return <span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><path d="M10 28a15 15 0 0 1 20-20M15 28A10 10 0 0 1 29 13M20 27a5 5 0 0 1 8-9" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"/><circle cx="27" cy="26" r="3.1" fill="currentColor"/></svg></span>;
}

function Radar() {
  return <div className="radar-art" aria-hidden="true"><svg viewBox="0 0 340 235" fill="none">
    <defs><pattern id="dots" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#c78766" opacity=".32"/></pattern><linearGradient id="sweep" x1="166" y1="120" x2="255" y2="44" gradientUnits="userSpaceOnUse"><stop stopColor="#e66b36" stopOpacity=".28"/><stop offset="1" stopColor="#e66b36" stopOpacity="0"/></linearGradient></defs>
    <rect width="340" height="235" fill="url(#dots)"/>
    <g stroke="#c77d57" strokeOpacity=".48"><circle cx="177" cy="119" r="94"/><circle cx="177" cy="119" r="72"/><circle cx="177" cy="119" r="50"/><circle cx="177" cy="119" r="27"/><path d="M66 119h222M177 8v222" strokeDasharray="3 5"/></g>
    <path d="M177 119 246 55a94 94 0 0 1 25 64Z" fill="url(#sweep)"/><path d="m177 119 69-64" stroke="#df6734" strokeWidth="1.8"/>
    <circle cx="177" cy="119" r="5" fill="#df6734"/><circle cx="246" cy="55" r="5" fill="#df6734" stroke="#fff2e8" strokeWidth="3"/><circle cx="120" cy="75" r="3.5" fill="#e58a5f"/><circle cx="222" cy="157" r="3" fill="#e58a5f"/>
  </svg></div>;
}

function Toggle({ checked, onChange, title, hint }: { checked: boolean; onChange: () => void; title: string; hint: string }) {
  return <button type="button" className="toggle-row" role="switch" aria-checked={checked} onClick={onChange}>
    <span><span className="toggle-title">{title}</span><span className="toggle-hint">{hint}</span></span><span className={`switch ${checked ? "on" : ""}`}><span /></span>
  </button>;
}

function IssueCard({ issue }: { issue: Issue }) {
  const badge = competition(issue);
  const tone = badge === "Fresh & Quiet" ? "fresh" : badge === "Claimable" ? "claimable" : badge === "Competitive" ? "competitive" : "open";
  const days = ageInDays(issue.createdAt);
  return <article className="issue-card">
    <div className="card-top"><span className="repo-name"><Code2 size={15} /> {issue.repo}</span><span className={`badge ${tone}`}><span className="badge-dot" />{badge}</span></div>
    <a className="issue-title" href={issue.url} target="_blank" rel="noreferrer">{issue.title} <ArrowUpRight size={18} /></a>
    <div className="issue-meta"><span><Code2 size={14} />{issue.language ?? "Language unavailable"}</span><span><Clock3 size={14} />{days === 0 ? "Today" : `${days} day${days === 1 ? "" : "s"} ago`}</span><span><MessageSquare size={14} />{issue.comments} comment{issue.comments === 1 ? "" : "s"}</span></div>
    {issue.labels.length > 0 && <div className="labels">{issue.labels.map((label, i) => <span className="label" key={`${label.name}-${i}`}><i style={{ backgroundColor: /^[0-9a-f]{6}$/i.test(label.color) ? `#${label.color}` : "#64748b" }} />{label.name}</span>)}</div>}
  </article>;
}

type Result = { issues: Issue[]; total: number; query: string; incomplete: boolean; hasMore: boolean };

export default function Finder() {
  const [draft, setDraft] = useState<Filters>({ ...defaults });
  const [applied, setApplied] = useState<Filters>({ ...defaults });
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; rate: boolean; reset?: string } | null>(null);
  const [validation, setValidation] = useState("");
  const [copied, setCopied] = useState(false);
  const [page, setPage] = useState(1);
  const controller = useRef<AbortController | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback(async (filters: Filters, nextPage = 1) => {
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    setLoading(true); setError(null);
    const params = new URLSearchParams({ repo: filters.repo.trim(), language: filters.language, age: String(filters.age), comments: String(filters.comments), excludePR: String(filters.excludePR), unassigned: String(filters.unassigned), page: String(nextPage) });
    try {
      const response = await fetch(`/api/issues?${params}`, { signal: abort.signal });
      const data = await response.json();
      if (!response.ok) { setError({ message: data.error ?? "Search failed. Please try again.", rate: response.status === 429, reset: data.resetAt }); return; }
      setResult(previous => nextPage > 1 && previous ? { ...data, issues: [...previous.issues, ...data.issues] } : data);
      setPage(nextPage);
    } catch (err) {
      if (!abort.signal.aborted) setError({ message: "Could not reach the issue search service. Please try again.", rate: false });
    } finally { if (!abort.signal.aborted) setLoading(false); }
  }, []);

  useEffect(() => { void search(defaults); return () => { controller.current?.abort(); if (copyTimer.current) clearTimeout(copyTimer.current); }; }, [search]);
  const update = <K extends keyof Filters>(key: K, value: Filters[K]) => setDraft(current => ({ ...current, [key]: value }));
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (draft.repo.trim() && !repoPattern.test(draft.repo.trim())) { setValidation("Enter a repository as owner/repo."); return; }
    setValidation(""); setApplied({ ...draft }); setResult(null); void search(draft);
  };
  const reset = () => { setDraft({ ...defaults }); setApplied({ ...defaults }); setValidation(""); setResult(null); void search(defaults); };
  const query = result?.query ?? buildQuery(applied);
  const githubSearch = `https://github.com/search?${new URLSearchParams({ q: query, type: "issues" })}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(query); setCopied(true); if (copyTimer.current) clearTimeout(copyTimer.current); copyTimer.current = setTimeout(() => setCopied(false), 2500); }
    catch { window.prompt("Copy this GitHub search query", query); }
  };

  return <>
    <header className="site-header"><div className="header-inner">
      <a href="/" className="brand" aria-label="FreshGFI home"><BrandMark /><span>Fresh<span className="brand-accent">GFI</span></span></a>
      <div className="header-divider" /><span className="nav-current"><Search size={16} /> Issue finder</span>
      <a className="header-link" href="https://github.com/search?type=issues" target="_blank" rel="noreferrer"><Github size={18} /> <span>GitHub Search</span><ArrowUpRight size={14} /></a>
    </div></header>
    <main className="main-shell w-full">
      <section className="hero"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" /> OPEN-SOURCE DISCOVERY</div>
        <h1>Find fresh good first issues<span className="hero-period">.</span></h1>
        <p>Discover recent GitHub issues with fewer comments and less competition.</p>
      </div><Radar /></section>
      <div className="workspace">
        <aside className="filters-panel"><div className="panel-heading"><span className="panel-icon"><SlidersHorizontal size={18} /></span><h2>Search filters</h2></div>
          <p className="panel-description">Narrow down your issue search.</p>
          <form onSubmit={submit}>
            <div className="field"><label htmlFor="repo">Repository <span>Optional</span></label><div className="input-wrap"><Github size={16} /><input id="repo" value={draft.repo} onChange={e => { update("repo", e.target.value); setValidation(""); }} placeholder="owner/repo" maxLength={150} aria-invalid={!!validation} aria-describedby={validation ? "repo-error" : "repo-hint"} /></div>
              {validation ? <p id="repo-error" className="field-error">{validation}</p> : <p className="field-hint" id="repo-hint">Leave blank to search globally.</p>}</div>
            <div className="field"><label htmlFor="language">Programming language</label><div className="select-wrap"><select id="language" value={draft.language} onChange={e => update("language", e.target.value)}>{languages.map(l => <option key={l} value={l}>{l === "All" ? "All languages" : l}</option>)}</select><ChevronDown size={16} /></div></div>
            <div className="field"><label htmlFor="age">Maximum age</label><div className="select-wrap"><select id="age" value={draft.age} onChange={e => update("age", Number(e.target.value))}>{[7, 30, 90].map(n => <option key={n} value={n}>Last {n} days</option>)}</select><ChevronDown size={16} /></div></div>
            <div className="field range-field"><div className="range-heading"><label htmlFor="comments">Max comments</label><output htmlFor="comments">{draft.comments}</output></div>
              <input id="comments" type="range" min="0" max={Math.max(20, draft.comments)} value={draft.comments} onChange={e => update("comments", Number(e.target.value))} style={{ background: `linear-gradient(to right, #e46b37 ${draft.comments / Math.max(20, draft.comments) * 100}%, #e8e5df 0%)` }} /><div className="range-ends"><span>0</span><span>20</span></div></div>
            <div className="toggle-group"><Toggle title="Exclude linked PRs" hint="Hide issues with linked PRs" checked={draft.excludePR} onChange={() => update("excludePR", !draft.excludePR)} /><Toggle title="Unassigned only" hint="Hide assigned issues" checked={draft.unassigned} onChange={() => update("unassigned", !draft.unassigned)} /></div>
            <button className="search-button" type="submit" disabled={loading}><Search size={17} /> {loading ? "Searching…" : "Find issues"}<ArrowRight size={17} /></button>
            <button className="reset-button" type="button" onClick={reset}><RefreshCw size={14} /> Reset filters</button>
          </form>
        </aside>
        <section className="results" aria-label="Issue search results" aria-busy={loading}>
          <div className="results-heading"><div><div className="results-kicker"><CircleDot size={13} /> SEARCH RESULTS</div><h2>Issue feed</h2></div>
            <button className="copy-button" type="button" onClick={copy}>{copied ? <Check size={16} /> : <Clipboard size={16} />} {copied ? "Copied" : "Copy search query"}</button></div>
          <div className="feed-summary"><span>{loading && !result ? "Searching GitHub…" : result ? `${result.total.toLocaleString()} matching issue${result.total === 1 ? "" : "s"}` : "GitHub issue search"}</span><span className="sort-note"><ArrowDown size={14} /> Newest first</span></div>
          {error && <div className="state-card error-state" role="alert"><span className="state-icon"><CircleAlert size={22} /></span><h3>{error.rate ? "GitHub rate limit reached" : "Search unavailable"}</h3><p>{error.message}</p>{error.reset && <p>Limit resets around {new Date(error.reset).toLocaleTimeString()}.</p>}<button type="button" className="secondary-button" onClick={() => void search(applied)}><RefreshCw size={15} /> Try again</button></div>}
          {loading && !result && !error && <div className="skeleton-list" aria-label="Loading issues">{[0, 1, 2].map(n => <div className="skeleton" key={n}><i/><i/><i/></div>)}</div>}
          {result && !error && <>
            {result.incomplete && <p className="notice">GitHub returned incomplete results. Try narrowing your search.</p>}
            {result.issues.length === 0 ? <div className="state-card"><span className="state-icon"><Search size={22} /></span><h3>No matching issues</h3><p>Try a longer age range, more comments, or a global search.</p><button className="secondary-button" onClick={reset}><RefreshCw size={15} /> Reset filters</button></div> : <div className="issue-list">{result.issues.map(issue => <IssueCard key={issue.id} issue={issue} />)}</div>}
            {result.hasMore && <button className="load-more" disabled={loading} onClick={() => void search(applied, page + 1)}>{loading ? "Loading…" : "Load more issues"} <ArrowDown size={15} /></button>}
          </>}
          <div className="query-link"><a href={githubSearch} target="_blank" rel="noreferrer">Open search on GitHub <ExternalLink size={14} /></a></div>
        </section>
      </div>
    </main>
    <footer className="site-footer"><span>FreshGFI</span><span>Built for open-source contributors</span></footer>
  </>;
}
