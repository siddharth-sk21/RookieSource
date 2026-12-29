function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isStringArray(value) {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isIssue(value) {
  return isRecord(value)
    && Number.isSafeInteger(value.id)
    && Number.isSafeInteger(value.number)
    && typeof value.title === 'string'
    && typeof value.htmlUrl === 'string'
    && value.htmlUrl.startsWith('https://github.com/')
    && value.state === 'open'
    && typeof value.repositoryFullName === 'string'
    && isStringArray(value.assignees)
    && isStringArray(value.labels)
    && Number.isSafeInteger(value.commentCount)
    && value.commentCount >= 0
    && typeof value.updatedAt === 'string';
}

function isSearchResponse(value) {
  return isRecord(value)
    && Number.isSafeInteger(value.totalCount)
    && value.totalCount >= 0
    && typeof value.incompleteResults === 'boolean'
    && Number.isInteger(value.page)
    && value.page >= 1
    && Number.isInteger(value.perPage)
    && value.perPage >= 1
    && value.perPage <= 100
    && Array.isArray(value.issues)
    && value.issues.every(isIssue);
}

function isCoverage(value) {
  return isRecord(value)
    && typeof value.complete === 'boolean'
    && Number.isInteger(value.windowDays)
    && Number.isInteger(value.scannedPages);
}

function isComment(value) {
  return isRecord(value)
    && (typeof value.id === 'number' || typeof value.id === 'string')
    && (typeof value.body === 'string' || value.body === null)
    && typeof value.createdAt === 'string'
    && (value.author === null || typeof value.author === 'string')
    && ['recent', 'aging', 'stale', undefined].includes(value.freshness)
    && (value.url === undefined || typeof value.url === 'string');
}

function isTimelineEvent(value) {
  return isRecord(value)
    && typeof value.event === 'string'
    && typeof value.createdAt === 'string'
    && (value.actor === undefined || value.actor === null || typeof value.actor === 'string')
    && (value.label === undefined || value.label === null || typeof value.label === 'string')
    && (value.assignee === undefined || value.assignee === null || typeof value.assignee === 'string')
    && (value.linkedIssue === undefined || (
      isRecord(value.linkedIssue)
      && Number.isSafeInteger(value.linkedIssue.number)
      && typeof value.linkedIssue.title === 'string'
      && typeof value.linkedIssue.state === 'string'
      && (value.linkedIssue.pullRequestUrl === null || typeof value.linkedIssue.pullRequestUrl === 'string')
      && (value.linkedIssue.mergedAt === undefined || value.linkedIssue.mergedAt === null || typeof value.linkedIssue.mergedAt === 'string')
    ));
}

function isEvidenceResponse(value) {
  return isRecord(value)
    && isRecord(value.issue)
    && Number.isSafeInteger(value.issue.number)
    && typeof value.issue.title === 'string'
    && typeof value.issue.repository === 'string'
    && typeof value.issue.state === 'string'
    && (typeof value.issue.body === 'string' || value.issue.body === null)
    && Number.isSafeInteger(value.issue.commentCount)
    && typeof value.issue.updatedAt === 'string'
    && (value.issue.author === null || typeof value.issue.author === 'string')
    && isStringArray(value.issue.labels)
    && isStringArray(value.issue.assignees)
    && isRecord(value.comments)
    && Array.isArray(value.comments.comments)
    && value.comments.comments.every(isComment)
    && isCoverage(value.comments.coverage)
    && isRecord(value.comments.detection)
    && ['complete', 'incomplete', 'unavailable'].includes(value.comments.detection.status)
    && Array.isArray(value.comments.detection.candidates)
    && value.comments.detection.candidates.every((candidate) =>
      isRecord(candidate) && typeof candidate.category === 'string' && typeof candidate.quote === 'string'
    )
    && isRecord(value.timeline)
    && Array.isArray(value.timeline.events)
    && value.timeline.events.every(isTimelineEvent)
    && isCoverage(value.timeline.coverage);
}

export async function searchIssues(filters, fetchApi = fetch) {
  const params = new URLSearchParams({
    page: String(filters.page ?? 1),
    perPage: String(filters.perPage ?? 20),
  });
  for (const key of ['keyword', 'repo']) {
    if (filters[key]?.trim()) params.set(key, filters[key].trim());
  }
  let response;
  try {
    response = await fetchApi(`/api/issues/search?${params}`);
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error('Issue search is temporarily unavailable. Please try again shortly.');
    }
    throw error;
  }
  if (!response.ok) {
    let data;
    try {
      data = await response.json();
    } catch {
      data = null;
    }
    const message = isRecord(data) && isRecord(data.error) && typeof data.error.message === 'string'
      ? data.error.message
      : response.status >= 500
        ? 'Issue search is temporarily unavailable. Please try again shortly.'
        : `Issue search failed (HTTP ${response.status}).`;
    throw new Error(message);
  }
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('Issue search returned an invalid response.');
  }
  if (!isSearchResponse(data)) {
    throw new Error('Issue search returned an invalid response.');
  }
  return data;
}

export async function getIssueEvidence(issue, fetchApi = fetch) {
  const [owner, repo] = issue.repositoryFullName.split('/');
  let response;
  try {
    response = await fetchApi(
      `/api/issues/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${issue.number}/evidence`
    );
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error('Issue evidence is temporarily unavailable. Please try again shortly.');
    }
    throw error;
  }
  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) {
    const message = isRecord(data) && isRecord(data.error) && typeof data.error.message === 'string'
      ? data.error.message
      : 'Issue evidence is temporarily unavailable. Please try again shortly.';
    throw new Error(message);
  }
  if (!isEvidenceResponse(data)) {
    throw new Error('Issue evidence returned an invalid response.');
  }
  return data;
}
