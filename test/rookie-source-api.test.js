import assert from 'node:assert/strict';
import test from 'node:test';
import { getIssueEvidence, searchIssues } from '../frontend/src/api/rookieSource.js';

const validResponse = {
  totalCount: 1,
  incompleteResults: false,
  page: 1,
  perPage: 20,
  issues: [{
    id: 501,
    number: 42,
    title: 'Add a feature',
    htmlUrl: 'https://github.com/acme/project/issues/42',
    state: 'open',
    repositoryFullName: 'acme/project',
    assignees: [],
    labels: [],
    commentCount: 0,
    updatedAt: '2025-01-02T00:00:00Z',
  }],
};

test('rejects search results with missing fields before the UI renders them', async () => {
  const malformedResponse = {
    ...validResponse,
    issues: [{ ...validResponse.issues[0] }],
  };
  delete malformedResponse.issues[0].assignees;
  await assert.rejects(
    searchIssues({}, async () => ({ ok: true, json: async () => malformedResponse })),
    /invalid response/i
  );
});

test('reports malformed JSON as an explicit search response error', async () => {
  await assert.rejects(
    searchIssues({}, async () => ({
      ok: true,
      json: async () => { throw new SyntaxError('Unexpected token'); },
    })),
    /invalid response/i
  );
});

test('reports non-JSON server errors as an unavailable API', async () => {
  await assert.rejects(
    searchIssues({}, async () => ({
      ok: false,
      status: 502,
      json: async () => { throw new SyntaxError('Proxy returned plain text'); },
    })),
    { message: 'Issue search is temporarily unavailable. Please try again shortly.' }
  );
});

test('reports network failures with a user-focused retry message', async () => {
  await assert.rejects(
    searchIssues({}, async () => { throw new TypeError('Failed to fetch'); }),
    { message: 'Issue search is temporarily unavailable. Please try again shortly.' }
  );
});

test('loads combined issue evidence from the existing endpoint', async () => {
  let requestedUrl;
  const evidence = {
    issue: {
      number: 42, title: 'Docs', repository: 'microsoft/vscode', state: 'open',
      body: null, author: null, labels: [], assignees: [], commentCount: 0, updatedAt: '2026-12-01',
    },
    comments: { comments: [], coverage: { complete: true, windowDays: 90, scannedPages: 1 }, detection: { status: 'unavailable', candidates: [] } },
    timeline: {
      events: [{
        event: 'cross-referenced',
        createdAt: '2026-12-01T00:00:00Z',
        linkedIssue: {
          number: 43,
          title: 'Fix docs',
          state: 'closed',
          pullRequestUrl: 'https://github.com/microsoft/vscode/pull/43',
          mergedAt: '2026-12-02T00:00:00Z',
        },
      }],
      coverage: { complete: true, windowDays: 90, scannedPages: 1 },
    },
  };
  const result = await getIssueEvidence(
    { repositoryFullName: 'microsoft/vscode', number: 42 },
    async (url) => {
      requestedUrl = url;
      return { ok: true, json: async () => evidence };
    }
  );
  assert.equal(requestedUrl, '/api/issues/microsoft/vscode/42/evidence');
  assert.equal(result.issue.title, 'Docs');
});

test('rejects timeline evidence with a malformed merged timestamp', async () => {
  const evidence = {
    issue: {
      number: 42, title: 'Docs', repository: 'microsoft/vscode', state: 'open',
      body: null, author: null, labels: [], assignees: [], commentCount: 0, updatedAt: '2026-12-01',
    },
    comments: { comments: [], coverage: { complete: true, windowDays: 90, scannedPages: 1 }, detection: { status: 'unavailable', candidates: [] } },
    timeline: {
      events: [{
        event: 'cross-referenced',
        createdAt: '2026-12-01T00:00:00Z',
        linkedIssue: {
          number: 43,
          title: 'Fix docs',
          state: 'closed',
          pullRequestUrl: 'https://github.com/microsoft/vscode/pull/43',
          mergedAt: {},
        },
      }],
      coverage: { complete: true, windowDays: 90, scannedPages: 1 },
    },
  };
  await assert.rejects(
    getIssueEvidence(
      { repositoryFullName: 'microsoft/vscode', number: 42 },
      async () => ({ ok: true, json: async () => evidence })
    ),
    /invalid response/i
  );
});

test('reports non-JSON evidence server errors as temporarily unavailable', async () => {
  await assert.rejects(
    getIssueEvidence(
      { repositoryFullName: 'microsoft/vscode', number: 42 },
      async () => ({
        ok: false,
        status: 502,
        json: async () => { throw new SyntaxError('Proxy returned plain text'); },
      })
    ),
    { message: 'Issue evidence is temporarily unavailable. Please try again shortly.' }
  );
});

test('rejects evidence responses missing required collection sections', async () => {
  await assert.rejects(
    getIssueEvidence(
      { repositoryFullName: 'microsoft/vscode', number: 42 },
      async () => ({ ok: true, json: async () => ({ issue: {}, comments: {}, timeline: {} }) })
    ),
    /invalid response/i
  );
});
