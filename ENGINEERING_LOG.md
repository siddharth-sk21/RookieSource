# Engineering Decision Log

## Project: Open-Source Issue Liveness Finder

### 001. Treat issue availability as an evidence question

An open issue or an empty assignee list does not prove availability. Missing,
incomplete, or conflicting evidence must not be presented as certainty; the
product should prefer an **Unknown** result to an unsupported availability
claim.

### 002. Keep search input plain text and filters application-controlled

Users may search with multiple words, but do not expose GitHub's search
qualifiers as user-controlled syntax. Quote individual terms and always apply
the required open-issue and issue-only filters.

### 003. Separate HTTP handling from GitHub API access

Express validates input and shapes HTTP responses. Separate GitHub services
call Octokit and normalize API responses, keeping external API details out of
route handlers.

### 004. Keep evidence collection separate from interpretation

The evidence endpoint combines issue details, comments, and timeline events.
Comments are scanned newest-first within a 90-day window. Timeline scanning
covers the same window and is capped at 10 pages of 100 events. Comment and
timeline coverage are reported independently so a partial fetch is not
presented as complete.

### 005. Require source-backed comment candidates

Candidate categories are `commitment`, `conditional_offer`, and
`progress_update`. Each accepted candidate must reference a valid comment index
and include a nonempty quote found literally in that comment. Author, date, and
freshness are attached locally, not trusted from model output. Model input
contains only comment indexes and text.

### 006. Do not infer availability from missing model results

The evidence endpoint does not return an Available/Taken verdict. If Gemini is
not configured, detection is marked `unavailable`; this is not equivalent to
finding no candidate. A valid empty model response means only that no candidate
was detected in the comments analyzed.

### 007. Gate Vertex AI behind explicit privacy readiness

Gemini uses Google's `@google/genai` SDK with Vertex AI. The application
requires project, location, model, and explicit ZDR/caching confirmation
environment variables before constructing the client. Those confirmation
variables are operator assertions, not proof that Google Cloud settings are
correct. Keep them unset until project-level ZDR is active and caching is
disabled. Live Vertex AI behavior has not yet been verified.
