import { useState } from 'react';
import { searchIssues } from './api/rookieSource.js';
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
      <SearchForm
        keyword={keyword}
        repo={repo}
        loading={loading}
        onKeywordChange={setKeyword}
        onRepoChange={setRepo}
        onSubmit={handleSubmit}
      />
      {error && <p className="error-message" role="alert">{error}</p>}
      <SearchResults
        result={result}
        loading={loading}
        error={error}
        onPageChange={(page) => runSearch(submittedFilters, page)}
      />
      <footer className="app-footer">
        Issue data comes from GitHub. Assessment and AI analysis are not part of
        this search view.
      </footer>
    </main>
  );
}

export default App;
