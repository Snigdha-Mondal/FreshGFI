import test from "node:test";
import assert from "node:assert/strict";
import { ageInDays, buildQuery, competition, defaults, repoPattern } from "../src/lib/issues.ts";

test("default query includes freshness and availability filters", () => {
  const query = buildQuery(defaults, new Date("2026-12-24T12:00:00Z"));
  assert.equal(query, 'is:issue is:open label:"good first issue" created:>=2026-09-25 comments:<=5 -linked:pr no:assignee');
});

test("optional filters and toggles affect the exact query", () => {
  const query = buildQuery({ ...defaults, repo: " vercel/next.js ", language: "TypeScript", age: 7, comments: 0, excludePR: false, unassigned: false }, new Date("2026-12-24T12:00:00Z"));
  assert.match(query, /created:>=2026-12-17/);
  assert.match(query, /comments:<=0 repo:vercel\/next.js language:TypeScript/);
  assert.doesNotMatch(query, /linked:pr|no:assignee/);
});

test("repository validation accepts names and rejects query injection", () => {
  assert.ok(repoPattern.test("owner/repo.js"));
  assert.ok(!repoPattern.test("owner/repo no:assignee"));
  assert.ok(!repoPattern.test("https://github.com/owner/repo"));
});

test("competition thresholds include boundaries and older quiet issues", () => {
  const date = days => new Date(Date.now() - days * 86400000).toISOString();
  assert.equal(competition({ createdAt: date(7), comments: 1 }), "Fresh & Quiet");
  assert.equal(competition({ createdAt: date(30), comments: 3 }), "Claimable");
  assert.equal(competition({ createdAt: date(1), comments: 4 }), "Competitive");
  assert.equal(competition({ createdAt: date(45), comments: 2 }), "Open");
  assert.equal(ageInDays("2026-12-24T00:00:00Z", Date.parse("2026-12-25T00:00:00Z")), 1);
});
