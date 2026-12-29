import { useEffect, useRef, useState } from 'react';
import { getIssueEvidence, searchIssues } from './api/rookieSource.js';
import IssueAssessment from './components/IssueAssessment.jsx';
import SearchForm from './components/SearchForm.jsx';
import SearchResults from './components/SearchResults.jsx';
import './App.css';

function App() {
  const [keyword, setKeyword] = useState('');
  const [repo, setRepo] = useState('');
  const [result, setResult] = useState(null);
  const [submittedFilters, setSubmittedFilters] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [assessment, setAssessment] = useState(null);
  const [assessmentError, setAssessmentError] = useState('');
  const [assessmentLoading, setAssessmentLoading] = useState(false);
  const assessmentRequest = useRef(0);
  const searchInputRef = useRef(null);
  const returningToSearch = useRef(false);

  useEffect(() => {
    if (!selectedIssue && !loading && returningToSearch.current) {
      searchInputRef.current?.focus();
      returningToSearch.current = false;
    }
  }, [selectedIssue, loading]);

  async function handleSelectIssue(issue) {
    const requestId = ++assessmentRequest.current;
    setSelectedIssue(issue);
    setAssessment(null);
    setAssessmentError('');
    setAssessmentLoading(true);
    try {
      const evidence = await getIssueEvidence(issue);
      if (requestId === assessmentRequest.current) setAssessment(evidence);
    } catch (requestError) {
      if (requestId === assessmentRequest.current) {
        setAssessmentError(requestError instanceof Error ? requestError.message : 'Issue evidence is unavailable.');
      }
    } finally {
      if (requestId === assessmentRequest.current) setAssessmentLoading(false);
    }
  }

  function handleBackToSearch() {
    assessmentRequest.current += 1;
    returningToSearch.current = true;
    setSelectedIssue(null);
    setAssessment(null);
    setAssessmentLoading(false);
  }

  async function runSearch(filters, page, clearResults = false) {
    setLoading(true);
    setError('');
    if (clearResults) setResult(null);
    try {
      setResult(await searchIssues({ ...filters, page }));
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Issue search failed.';
      setError(clearResults
        ? message
        : `Could not load page ${page}; still showing page ${result?.page ?? 1}. ${message}`);
      if (clearResults) setResult(null);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const filters = { keyword: keyword.trim(), repo: repo.trim() };
    if (!filters.keyword && !filters.repo) {
      setError('Enter a topic, repository, or both to search.');
      setResult(null);
      return;
    }
    setSubmittedFilters(filters);
    runSearch(filters, 1, true);
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <span className="brand-mark" aria-hidden="true">R</span>
        <span>RookieSource</span>
      </header>
      <section className="welcome">
        <p className="eyebrow">OPEN-SOURCE CONTRIBUTOR TOOL</p>
        <h1>Find an issue to explore.</h1>
        <p className="intro">
          Search open GitHub issues by topic, repository, or both. Search
          signals provide context; they do not prove whether work is available.
        </p>
      </section>
      {!selectedIssue && <SearchForm
        keyword={keyword}
        repo={repo}
        loading={loading}
        inputRef={searchInputRef}
        onKeywordChange={setKeyword}
        onRepoChange={setRepo}
        onSubmit={handleSubmit}
      />}
      {!selectedIssue && error && <p className="error-message" role="alert">{error}</p>}
      {!selectedIssue && <SearchResults
        result={result}
        loading={loading}
        error={error}
        onPageChange={(page) => runSearch(submittedFilters, page)}
        onSelectIssue={handleSelectIssue}
      />}
      {selectedIssue && <IssueAssessment
        issue={selectedIssue}
        evidence={assessment}
        loading={assessmentLoading}
        error={assessmentError}
        onBack={handleBackToSearch}
        onRetry={() => handleSelectIssue(selectedIssue)}
      />}
      <footer className="app-footer">
        Issue details and activity come from GitHub. Collected evidence does
        not establish issue availability or ownership.
      </footer>
    </main>
  );
}

export default App;
