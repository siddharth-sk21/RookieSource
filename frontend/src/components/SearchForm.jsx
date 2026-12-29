function SearchForm({ keyword, repo, loading, inputRef, onKeywordChange, onRepoChange, onSubmit }) {
  return (
    <form className="search-form" onSubmit={onSubmit}>
      <label>
        Topic
        <input ref={inputRef} value={keyword} onChange={(event) => onKeywordChange(event.target.value)} placeholder="e.g. documentation" disabled={loading} />
      </label>
      <label>
        Repository
        <input value={repo} onChange={(event) => onRepoChange(event.target.value)} placeholder="owner/repository" disabled={loading} />
      </label>
      <button type="submit" disabled={loading}>
        {loading ? 'Searching…' : 'Search issues'}
      </button>
    </form>
  );
}

export default SearchForm;
