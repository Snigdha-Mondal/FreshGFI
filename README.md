# FreshGFI

Fresh Good First Issue Finder searches GitHub for recent, low-comment open issues labeled `good first issue`.

## Getting started

Use Node.js 22.6 or newer.

```sh
npm install
```

Optionally copy `.env.example` to `.env.local` and set `GITHUB_TOKEN` to a GitHub token. The token stays on the server. Without one, GitHub's unauthenticated rate limits apply.

```sh
npm run dev
```

Open http://localhost:3000. Choose filters and select **Find issues**. The query buttons copy the applied query or open it on GitHub.

## Checks

```sh
npm test
npm run lint
npm run build
```

## API

`GET /api/issues` accepts `repo` (optional `owner/repo`), `language` (one of the languages in `src/lib/issues.ts`, or `All`), `age` (`7`, `30`, or `90`), `comments` (0–100), `excludePR` and `unassigned` (`true` or `false`), and `page` (1–50). Defaults match the UI. Results are sorted newest first and include the generated GitHub query and pagination metadata.

GitHub limits searches to the first 1,000 results. Repository language is retrieved from repository metadata and may be unavailable if that request fails. Search results can be incomplete when GitHub reports a timeout.

Badges use whole days since creation. **Fresh & Quiet** means at most 7 days and 1 comment, **Claimable** means at most 30 days and 3 comments, and **Competitive** means more than 3 comments. Older issues with at most 3 comments are marked **Open**.
