import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { createIssueEvidenceService } from '../src/github/issue-evidence.js';
import { GeminiConfigurationError } from '../src/gemini-config.js';

const issue = { owner: 'acme', repo: 'app', number: 42, now: new Date('2026-12-01T00:00:00Z') };

function listen(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, () => resolve(server));
  });
}

test('combines issue, comment detection, and timeline evidence', async () => {
  const requestedPages = [];
  const getEvidence = createIssueEvidenceService({
    getIssueDetails: async () => ({ title: 'Improve docs' }),
    getIssueComments: async ({ page }) => {
      requestedPages.push(page);
      return page === 1
        ? [{ id: 1, author: 'dev', body: 'I will take this', createdAt: '2026-11-20' }]
        : [];
    },
    getIssueTimeline: async () => [{ event: 'assigned', createdAt: '2026-11-21' }],
    createAnalyzer: () => async () => [{ commentIndex: 0, category: 'commitment', quote: 'I will take this' }],
    maxCommentsPerChunk: 10,
  });
  const result = await getEvidence(issue);
  assert.equal(result.issue.title, 'Improve docs');
  assert.deepEqual(requestedPages, [1, 2]);
  assert.equal(result.comments.detection.candidates[0].author, 'dev');
  assert.equal(result.timeline.events[0].event, 'assigned');
});

test('returns fetched evidence with unavailable detection when Gemini is unconfigured', async () => {
  const getEvidence = createIssueEvidenceService({
    getIssueDetails: async () => ({ title: 'Improve docs' }),
    getIssueComments: async () => [],
    getIssueTimeline: async () => [],
    createAnalyzer: () => { throw new GeminiConfigurationError('Not configured'); },
  });
  const result = await getEvidence(issue);
  assert.equal(result.comments.detection.status, 'unavailable');
  assert.equal(result.comments.coverage.complete, true);
  assert.equal(result.timeline.coverage.complete, true);
});

test('returns combined evidence from the evidence endpoint', async (context) => {
  const server = await listen(createApp({
    getIssueEvidence: async (parameters) => ({ issue: { number: parameters.number }, comments: {}, timeline: {} }),
  }));
  context.after(() => server.close());
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/issues/acme/app/42/evidence`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { issue: { number: 42 }, comments: {}, timeline: {} });
});

test('rejects invalid evidence endpoint parameters before calling the service', async (context) => {
  let called = false;
  const server = await listen(createApp({ getIssueEvidence: async () => { called = true; } }));
  context.after(() => server.close());
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/issues/bad%20owner/app/42/evidence`);
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, 'INVALID_ISSUE_PARAMETERS');
  assert.equal(called, false);
});
