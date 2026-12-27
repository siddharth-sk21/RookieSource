# RookieSource

## Run the API

Install dependencies with `npm install`, then start the server with `npm start`.
The server listens on port `3000` by default; set `PORT` to change it.

`GITHUB_TOKEN` is optional for public issue search, but configuring a GitHub
personal access token through this environment variable increases the API rate
limit. Do not commit the token.

Gemini analysis uses Vertex AI through Google's `@google/genai` SDK. It requires
`GOOGLE_CLOUD_PROJECT`, `GOOGLE_CLOUD_LOCATION`, `GEMINI_MODEL`,
`GEMINI_ZDR_CONFIRMED=true`, and `GEMINI_CACHING_DISABLED=true`. The last two
are operator confirmations; the application cannot verify the project's ZDR or
caching configuration. Set them only after verifying those settings in Google
Cloud. Until the required configuration is present, the evidence endpoint
returns collected GitHub data with detection marked `unavailable`. When enabled,
the model receives comment indexes and text only; author and date metadata stay
local. No availability verdict is produced.

## Search open issues

```text
GET /api/issues/search?keyword=documentation&repo=microsoft/vscode&page=1&perPage=20
```

Provide a topic `keyword`, a repository `repo` in `owner/name` format, or both.
Without `repo`, the search remains global; with it, GitHub limits results to
that repository. Repository-only searches are supported. `page` defaults to
`1` and `perPage` defaults to `20`; the API accepts pages from `1` to `1000`
and up to `100` results per page. The response includes GitHub's total result
count and normalized issue data.

## Fetch issue comments

```text
GET /api/issues/{owner}/{repo}/{number}/comments?page=1&perPage=100
```

`page` defaults to `1` and accepts values from `1` to `1000`. `perPage` defaults
to `100` and accepts values from `1` to `100`. The response contains one page of
normalized comments; increase `page` to retrieve subsequent comments.

## Fetch issue timeline

```text
GET /api/issues/{owner}/{repo}/{number}/timeline?page=1&perPage=100
```

Pagination defaults to page `1` and `100` events per page; `page` is limited to
`1000` and `perPage` to `100`. Common event types are normalized; other events
return generic event, timestamp, and actor data. Request later pages as needed.

## Fetch issue evidence

```text
GET /api/issues/{owner}/{repo}/{number}/evidence
```

Returns issue details, comments from the last 90 days with detection candidates
and coverage, and timeline events from the last 90 days. Timeline scanning is
capped at 10 pages of 100 events; a reached cap or fetch failure is reported as
incomplete coverage. The response provides evidence only, not an availability
verdict. If Gemini is not configured with the required ZDR and caching
confirmations, evidence is still returned with detection marked unavailable.

Run the test suite with `npm test`.

Live Vertex AI requests require a Google Cloud project with billing and the
Vertex AI API enabled, plus Application Default Credentials in the runtime
environment. Do not commit credentials or send them in issue reports. Live
Vertex AI behavior has not yet been verified in this project.
