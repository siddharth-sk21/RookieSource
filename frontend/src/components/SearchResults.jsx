function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleDateString();
}

function SearchResults({ result, loading, error, onPageChange, onSelectIssue }) {
  if (!result && loading) return <p className="status-message" role="status">Searching GitHub…</p>;
  if (!result && error) return null;
  if (!result) return <p className="status-message">Enter a topic or repository to begin.</p>;

  const pages = Math.ceil(Math.min(result.totalCount, 1000) / result.perPage);
  return (
    <section className="results" aria-live="polite">
      {result.incompleteResults && (
        <p className="warning-message" role="status">GitHub reports that these search results may be incomplete.</p>
      )}
      <div className="results-heading">
        <h2>Search results</h2>
        <span>{result.totalCount.toLocaleString()} matching issues</span>
      </div>
      {result.issues.length === 0 ? (
        <p className="status-message">No matching issues found. Try a different topic or repository.</p>
      ) : (
        <ul className="issue-list">
          {result.issues.map((issue) => (
            <li className="issue-card" key={issue.id}>
              <div className="issue-title-row">
                <span className="open-indicator" aria-hidden="true" />
                <span className="issue-state">Open</span>
                <a href={issue.htmlUrl} target="_blank" rel="noreferrer">{issue.title}</a>
              </div>
              <button className="assessment-link" type="button" onClick={() => onSelectIssue(issue)}>
                View issue assessment
              </button>
              <p className="issue-repository">{issue.repositoryFullName} · #{issue.number}</p>
              <div className="issue-meta">
                <span>{issue.assignees.length ? `Assigned: ${issue.assignees.join(', ')}` : 'No assignees listed'}</span>
                <span>{issue.commentCount} comments</span>
                <span>Updated {formatDate(issue.updatedAt)}</span>
              </div>
              {issue.labels.length > 0 && (
                <ul className="label-list" aria-label="Issue labels">
                  {issue.labels.map((label) => <li key={label}>{label}</li>)}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <nav className="pagination" aria-label="Search result pages">
          <button type="button" disabled={loading || result.page <= 1} onClick={() => onPageChange(result.page - 1)}>
            Previous
          </button>
          <span>Page {result.page} of {pages}</span>
          <button type="button" disabled={loading || result.page >= pages} onClick={() => onPageChange(result.page + 1)}>
            Next
          </button>
        </nav>
      )}
      {loading && <p className="status-message" role="status">Loading page…</p>}
    </section>
  );
}

export default SearchResults;
