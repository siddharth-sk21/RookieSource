import { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkFilterHtmlComments from '../markdown/remark-filter-html-comments.js';

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown date' : date.toLocaleDateString();
}

function Coverage({ name, coverage }) {
  const status = coverage?.complete ? 'Complete' : 'Incomplete';
  return <li>{name}: {status} ({coverage?.windowDays ?? 90}-day window)</li>;
}

function IssueAssessment({ issue, evidence, loading, error, onBack, onRetry }) {
  const backButtonRef = useRef(null);
  useEffect(() => {
    backButtonRef.current?.focus();
  }, []);

  const details = evidence?.issue;
  const comments = evidence?.comments;
  const timeline = evidence?.timeline;
  const pullRequests = [...new Map(
    (timeline?.events ?? [])
      .map((event) => event.linkedIssue)
      .filter((linkedIssue) => linkedIssue?.pullRequestUrl)
      .map((pullRequest) => [pullRequest.pullRequestUrl, pullRequest])
  ).values()];
  const detectionStatus = comments?.detection?.status;

  return (
    <article className="assessment">
      <button ref={backButtonRef} type="button" onClick={onBack}>Back to search</button>
      {loading ? <p role="status">Loading issue evidence…</p> : error || !evidence ? (
        <>
          <p className="error-message" role="alert">{error || 'Issue evidence is unavailable.'}</p>
          <button type="button" onClick={onRetry}>Try again</button>
        </>
      ) : (
        <>
          <header>
            <p className="eyebrow">{details.repository}</p>
            <h2>{details.title}</h2>
            <a href={`https://github.com/${details.repository}/issues/${details.number}`} target="_blank" rel="noreferrer">
              Open original issue #{details.number} on GitHub
            </a>
            <p>{details.state === 'open' ? 'Open' : `Issue state: ${details.state}`}</p>
          </header>
          <p className="assessment-explanation">
            Collected activity can offer context, but it does not prove whether this issue is available to work on.
          </p>
          <section>
            <h3>Issue details</h3>
            <div className="issue-body markdown-body">
              <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkFilterHtmlComments]}
                skipHtml
                components={{
                  a: ({ href, children }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>,
                }}
              >
                {details.body || 'No description provided.'}
              </ReactMarkdown>
            </div>
            <p>Author: {details.author || 'Unknown'} · Assignees: {details.assignees?.join(', ') || 'None listed'}</p>
            <p>Labels: {details.labels?.join(', ') || 'None'}</p>
            <p>Updated {formatDate(details.updatedAt)} · {details.commentCount} total comments</p>
          </section>
          <section>
            <h3>Evidence collection</h3>
            <ul className="coverage-list">
              <Coverage name="Comments" coverage={comments.coverage} />
              <Coverage name="Timeline" coverage={timeline.coverage} />
            </ul>
            {detectionStatus === 'unavailable'
              ? <p className="status-message">AI analysis unavailable. Comment evidence was not analyzed.</p>
              : <p className="status-message">AI analysis: {detectionStatus || 'unavailable'}.</p>}
            {detectionStatus === 'incomplete' && <p className="warning-message">Comment analysis did not finish; any signals found may be incomplete.</p>}
            {comments.detection?.candidates?.length > 0 ? (
              <ul className="signal-list">
                {comments.detection.candidates.map((candidate, index) => (
                  <li key={`${candidate.commentIndex}-${index}`}>
                    <strong>{candidate.category.replaceAll('_', ' ')}</strong>: “{candidate.quote}”
                  </li>
                ))}
              </ul>
            ) : detectionStatus === 'complete' ? <p>No comment signals were identified.</p> : null}
            <p className="status-message">Signals are excerpts for review, not an availability or ownership verdict.</p>
          </section>
          <section>
            <h3>Recent comments ({comments.comments.length} in the {comments.coverage.windowDays}-day window)</h3>
            {comments.comments.length === 0 ? <p>No comments in the collected period.</p> : (
              <ul className="activity-list">
                {comments.comments.slice(0, 10).map((comment) => (
                  <li key={comment.id}>
                    <p>{comment.author || 'Unknown author'} · {formatDate(comment.createdAt)} · {comment.freshness || 'freshness unknown'}</p>
                    <p className="issue-body">{comment.body}</p>
                    {comment.url && <a href={comment.url} target="_blank" rel="noreferrer">View comment source</a>}
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section>
            <h3>Related pull requests</h3>
            {pullRequests.length === 0 ? <p>No related pull requests were found in the collected timeline.</p> : (
              <ul>{pullRequests.map((pullRequest) => (
                <li key={pullRequest.pullRequestUrl}>
                  <a href={pullRequest.pullRequestUrl} target="_blank" rel="noreferrer">
                    #{pullRequest.number} {pullRequest.title}
                  </a> · {pullRequest.mergedAt ? 'Merged' : pullRequest.state}
                </li>
              ))}</ul>
            )}
          </section>
          <section>
            <h3>Recent timeline activity ({timeline.events.length})</h3>
            {timeline.events.length === 0 ? <p>No recent timeline events were collected.</p> : (
              <ul className="activity-list">
                {timeline.events.slice(0, 20).map((event, index) => (
                  <li key={`${event.event}-${event.createdAt}-${index}`}>
                    {event.event.replaceAll('-', ' ')} · {formatDate(event.createdAt)}
                    {event.actor ? ` · @${event.actor}` : ''}
                    {event.label ? ` · ${event.label}` : ''}
                    {event.assignee ? ` · @${event.assignee}` : ''}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </article>
  );
}

export default IssueAssessment;
