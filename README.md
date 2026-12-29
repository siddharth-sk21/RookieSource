# RookieSource

RookieSource helps open-source contributors find open GitHub issues and review
the activity and evidence around them. Search results and collected activity
provide context; they do not prove that an issue is available to work on.
RookieSource does not label issues as “available” or “taken.”

## What it does

- Search open GitHub issues by topic, repository, or both.
- Browse and paginate search results, then open an issue assessment.
- Review issue details, assignees, labels, recent comments, and timeline activity.
- See comment freshness, evidence-collection coverage, and related pull requests
  when they are referenced by collected timeline activity.
- Follow links to the original GitHub issue, comments, and related pull requests.
- Display an explicit AI-analysis-unavailable state when the optional Gemini
  integration is not configured.
- Render issue descriptions as GitHub-flavored Markdown while suppressing HTML
  comments and keeping raw HTML disabled.

## Technology

- Frontend: React and JavaScript, built with Vite.
- Backend: Node.js, Express, and JavaScript.
- GitHub API: Octokit.
- Frontend-to-backend requests: Fetch API through Vite’s `/api` development proxy.
- Validation: Zod for backend request parameters.
- Optional AI analysis: Gemini through Google’s Gen AI SDK and Vertex AI.

## Project layout

```text
frontend/
  src/
    api/                 Frontend API client and response validation
    components/          Search and issue assessment views
    markdown/            Markdown AST filtering
  vite.config.js         Development server and backend proxy
src/
  app.js                 Express routes and request validation
  github/                GitHub API services and evidence collection
  gemini-*.js            Optional Gemini configuration and analysis
test/                    Node.js test suite
```

## Run locally

Use two terminals. Run the commands below from the repository root.

**Terminal 1 — API server:**

```sh
npm install
npm start
```

The API listens on port `3000` by default. If you change `PORT`, also update
the `/api` proxy target in `frontend/vite.config.js` for local frontend use.

**Terminal 2 — frontend development server:**

```sh
npm --prefix frontend install
npm --prefix frontend run dev
```

Open the local URL Vite prints, usually `http://localhost:5173`. Vite forwards
frontend requests under `/api` to the API server on port `3000`.

If your terminal is already in the `frontend` directory, use `npm install` and
`npm run dev` there; do not prefix the command with `frontend` again.

## Configuration

### GitHub

`GITHUB_TOKEN` is optional for public GitHub data. Configuring a token can raise
GitHub API rate limits. Keep it in your environment; never commit it.

### Optional Gemini analysis

Gemini uses Vertex AI. Configure these environment variables to enable it:

- `GOOGLE_CLOUD_PROJECT`
- `GOOGLE_CLOUD_LOCATION`
- `GEMINI_MODEL`
- `GEMINI_ZDR_CONFIRMED=true`
- `GEMINI_CACHING_DISABLED=true`

The last two values are operator confirmations. The application cannot verify
the project's Zero Data Retention or caching configuration; confirm those
settings in Google Cloud before setting them. Live Vertex AI requests also
require billing, the Vertex AI API, and Application Default Credentials.

Without valid configuration, GitHub evidence is still returned and comment
detection is marked `unavailable`. When enabled, the model receives comment
indexes and text; author/date metadata stays in the application. Model output
is validated against the source comments. No availability verdict is produced.
Live Vertex AI behavior has not yet been verified in this project.

## API

The frontend uses these endpoints. Path parameters in braces are placeholders.

### Search open issues

```http
GET /api/issues/search?keyword=documentation&repo=microsoft/vscode&page=1&perPage=20
```

Provide `keyword`, `repo` in `owner/name` format, or both. Omitting `repo`
searches globally; repository-only searches are supported. Only open issues
(not pull requests) are returned.

- `page`: defaults to `1`; accepted range is `1`–`1000`.
- `perPage`: defaults to `20`; accepted range is `1`–`100`.
- Results include GitHub’s total match count, incomplete-results flag, paging
  information, and normalized issue fields.

GitHub Search only makes the first 1,000 matches retrievable. The frontend
therefore limits the available pages to those 1,000 results, even when the
reported total count is higher.

### Get issue details

```http
GET /api/issues/{owner}/{repo}/{number}
```

Returns normalized issue details, including the description, state, author,
assignees, labels, update time, and total comment count.

### Get issue comments

```http
GET /api/issues/{owner}/{repo}/{number}/comments?page=1&perPage=100
```

Returns one page of normalized comments. `page` defaults to `1` and
`perPage` defaults to `100`; each accepts values up to `1000` and `100`,
respectively.

### Get issue timeline

```http
GET /api/issues/{owner}/{repo}/{number}/timeline?page=1&perPage=100
```

Returns one page of normalized timeline events. Pagination defaults to page
`1` and `100` events per page; the maximums are `1000` and `100`.

### Get combined evidence

```http
GET /api/issues/{owner}/{repo}/{number}/evidence
```

Returns issue details, recent comments, comment-detection status and candidates,
timeline activity, and collection coverage:

- Comment and timeline evidence is collected for a 90-day window.
- Comment freshness is labeled `recent` (up to 30 days) or `aging` (31–90 days).
- Comment scanning stops at the 90-day cutoff. Timeline scanning is limited to
  10 pages of 100 events; reaching the limit or a fetch failure marks coverage
  incomplete.
- “Complete” means collection finished for the stated window; it does not mean
  all historical issue activity was collected.
- Related pull requests are shown when the collected timeline includes a
  cross-reference to a pull request.

Evidence and model-generated comment signals are context for contributors to
review, not proof of issue ownership, availability, or completion.

## Tests and build

Run the Node.js test suite from the repository root:

```sh
npm test
```

Create a production frontend build:

```sh
npm --prefix frontend run build
```

## Known limits

- Search pagination cannot retrieve beyond GitHub’s first 1,000 matches.
- Evidence collection covers a recent 90-day window; timeline collection also
  has a page cap. Coverage is reported when collection is incomplete.
- A missing related pull request in the assessment is not proof that no related
  pull request exists.
- Gemini analysis is optional and requires the cloud configuration described
  above; otherwise its state is shown as unavailable.
