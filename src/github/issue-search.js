import { Octokit } from '@octokit/rest';

function getRepositoryFullName(repositoryApiUrl) {
  if (!repositoryApiUrl) {
    return null;
  }

  const segments = new URL(repositoryApiUrl).pathname.split('/').filter(Boolean);
  const repositoryIndex = segments.indexOf('repos');

  if (repositoryIndex === -1 || segments.length <= repositoryIndex + 2) {
    return null;
  }

  return `${segments[repositoryIndex + 1]}/${segments[repositoryIndex + 2]}`;
}

function normalizeIssue(issue) {
  const repositoryApiUrl = issue.repository_url;

  return {
    id: issue.id,
    number: issue.number,
    title: issue.title,
    body: issue.body,
    htmlUrl: issue.html_url,
    state: issue.state,
    createdAt: issue.created_at,
    updatedAt: issue.updated_at,
    closedAt: issue.closed_at,
    authorLogin: issue.user?.login ?? null,
    labels: (issue.labels ?? []).map((label) =>
      typeof label === 'string' ? label : label.name
    ),
    assignees: (issue.assignees ?? []).map((assignee) => assignee.login),
    commentCount: issue.comments,
    repositoryFullName:
      issue.repository?.full_name ?? getRepositoryFullName(repositoryApiUrl),
    repositoryApiUrl,
  };
}

const REPOSITORY_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?\/[A-Za-z0-9._-]{1,100}$/;

function buildSearchQuery(keyword, repo) {
  if (keyword !== undefined && typeof keyword !== 'string') {
    throw new TypeError('Search keyword must be a string.');
  }

  if (keyword !== undefined && /["\\]/.test(keyword)) {
    throw new TypeError('Search keyword cannot contain quotes or backslashes.');
  }

  const terms = keyword?.trim().split(/\s+/).filter(Boolean) ?? [];

  if (terms.length === 0 && !repo) {
    throw new TypeError('Provide a search keyword or repository.');
  }
  if (repo !== undefined && (typeof repo !== 'string' || !REPOSITORY_PATTERN.test(repo))) {
    throw new TypeError('Repository must use the owner/repository format.');
  }

  return [
    terms.map((term) => `"${term}"`).join(' '), 'is:issue', 'is:open',
    ...(repo ? [`repo:${repo}`] : []),
  ].filter(Boolean).join(' ');
}

export function createIssueSearch(client) {
  return async function searchIssues({ keyword, repo, page, perPage }) {
    const response = await client.rest.search.issuesAndPullRequests({
      q: buildSearchQuery(keyword, repo),
      page,
      per_page: perPage,
    });

    return {
      totalCount: response.data.total_count,
      incompleteResults: response.data.incomplete_results,
      page,
      perPage,
      issues: response.data.items.map(normalizeIssue),
    };
  };
}

const octokit = new Octokit(
  process.env.GITHUB_TOKEN ? { auth: process.env.GITHUB_TOKEN } : {}
);

export const searchGitHubIssues = createIssueSearch(octokit);
