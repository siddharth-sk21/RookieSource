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
