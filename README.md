# FreshGFI

### Live link: https://freshgfi.vercel.app/

## About

FreshGFI (Fresh Good First Issue Finder) helps open-source contributors find recent GitHub issues with fewer comments and less competition. Search globally or narrow your results to a repository or programming language.

## How to use

1. Open [FreshGFI](https://freshgfi.vercel.app/).
2. Optionally enter a repository in `owner/repo` format and select a programming language.
3. Choose the maximum issue age and comment count. Toggle **Exclude linked PRs** and **Unassigned only** as needed.
4. Select **Find issues** to search.
5. Review the issue list and competition badges, then select an issue title to open it on GitHub.

Use **Copy search query** to copy the applied GitHub query, or **Open search on GitHub** to view it directly on GitHub.

### Competition badges

| Badge | Criteria |
| --- | --- |
| Fresh & Quiet | At most 7 days old and 1 comment |
| Claimable | At most 30 days old and 3 comments, excluding Fresh & Quiet |
| Competitive | More than 3 comments |
| Open | Older than 30 days with at most 3 comments |

## Tech stack

- Next.js with App Router
- TypeScript and React
- Tailwind CSS
- GitHub Search Issues REST API
- Bebas Neue and Montserrat via Fontsource
- Lucide React icons

## Run locally

Use Node.js 22.6 or newer.

```sh
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

For a higher GitHub API rate limit, optionally copy `.env.example` to `.env.local` and set `GITHUB_TOKEN`. The token stays on the server.

## Checks

```sh
npm test
npm run lint
npm run build
```

## API

`GET /api/issues` accepts `repo` (optional `owner/repo`), `language` (one of the languages in `src/lib/issues.ts`, or `All`), `age` (`7`, `30`, or `90`), `comments` (0–100), `excludePR` and `unassigned` (`true` or `false`), and `page` (1–50). Defaults match the UI. Results are sorted newest first and include the generated GitHub query and pagination metadata.

GitHub limits searches to the first 1,000 results. Repository language may be unavailable if its metadata request fails. Search results can be incomplete when GitHub reports a timeout.

## License

Distributed under the [MIT License](LICENSE).
