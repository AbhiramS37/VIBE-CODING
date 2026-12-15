
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import {
  Newspaper, Search, Bookmark, History, Sparkles,
  X, Clock, Globe, ArrowUpRight, Loader2, Trash2
} from "lucide-react";
import "./App.css";

const API = "http://127.0.0.1:8000";
const categories = ["All", "Tech", "Finance", "Global", "Sports"];

const userId = localStorage.getItem("newsflow_user") ||
  crypto.randomUUID();

localStorage.setItem("newsflow_user", userId);

function App() {
  const [articles, setArticles] = useState([]);
  const [category, setCategory] = useState("All");
  const [view, setView] = useState("feed");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [bookmarks, setBookmarks] = useState([]);
  const [summaries, setSummaries] = useState({});
  const [summarizing, setSummarizing] = useState({});
  const [toast, setToast] = useState("");
  const [recommendation, setRecommendation] = useState("");
  const loader = useRef(null);

  function notify(message) {
    setToast(message);
    setTimeout(() => setToast(""), 2500);
  }

  async function loadBookmarks() {
    try {
      const res = await axios.get(`${API}/bookmarks/${userId}`);
      setBookmarks(res.data.map(item => item.article));
    } catch {
      setError("Unable to load bookmarks.");
    }
  }

  useEffect(() => {
    loadBookmarks();
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchArticles() {
      setLoading(true);
      setError("");

      try {
        let res;

        if (view === "bookmarks") {
          res = await axios.get(`${API}/bookmarks/${userId}`);
          if (!cancelled) {
            setArticles(res.data.map(item => item.article));
            setHasMore(false);
          }
        } else if (view === "history") {
          res = await axios.get(`${API}/history/${userId}`);
          if (!cancelled) {
            setArticles(res.data.map(item => item.article));
            setHasMore(false);
          }
        } else if (view === "recommended") {
          res = await axios.get(`${API}/recommendations/${userId}`);
          if (!cancelled) {
            setArticles(res.data.articles);
            setRecommendation(res.data.message);
            setHasMore(false);
          }
        } else {
          res = await axios.get(`${API}/news`, {
            params: { category, page, search: query }
          });

          if (!cancelled) {
            setArticles(previous => {
              const combined = page === 1
                ? res.data.articles
                : [...previous, ...res.data.articles];

              return [...new Map(
                combined.map(a => [a.id, a])
              ).values()];
            });

            setHasMore(res.data.hasMore);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.detail ||
            "Could not load news. Check the backend.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchArticles();

    return () => { cancelled = true; };
  }, [category, page, query, view]);

  useEffect(() => {
    if (loading || !hasMore || view !== "feed") return;

    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        observer.disconnect();
        setPage(p => p + 1);
      }
    }, { rootMargin: "150px" });

    if (loader.current) observer.observe(loader.current);

    return () => observer.disconnect();
  }, [loading, hasMore, view, articles]);

  function changeView(nextView) {
    if (nextView === view) return;
    setArticles([]);
    setPage(1);
    setHasMore(nextView === "feed");
    setView(nextView);
    setError("");
  }

  function changeCategory(nextCategory) {
    if (category === nextCategory && view === "feed" && !query) return;
    setCategory(nextCategory);
    setView("feed");
    setQuery("");
    setSearch("");
    setArticles([]);
    setPage(1);
    setHasMore(true);
  }

  function handleSearch(e) {
    e.preventDefault();

    if (view === "feed" && query === search.trim()) return;

    setView("feed");
    setPage(1);
    setArticles([]);
    setHasMore(true);
    setQuery(search.trim());
  }

  async function toggleBookmark(article) {
    const saved = bookmarks.some(b => b.id === article.id);

    try {
      if (saved) {
        await axios.delete(`${API}/bookmarks/${userId}/${article.id}`);
        setBookmarks(prev => prev.filter(b => b.id !== article.id));

        if (view === "bookmarks") {
          setArticles(prev => prev.filter(a => a.id !== article.id));
        }

        notify("Bookmark removed");
      } else {
        await axios.post(`${API}/bookmarks`, {
          user_id: userId, article
        });

        setBookmarks(prev => [...prev, article]);
        notify("Article bookmarked");
      }
    } catch {
      notify("Unable to update bookmark");
    }
  }

  async function addHistory(article) {
    try {
      await axios.post(`${API}/history`, {
        user_id: userId, article
      });

      notify("Added to reading history");
    } catch {
      notify("Unable to save history");
    }
  }

  async function summarize(article) {
    if (summaries[article.id]) {
      setSummaries(prev => {
        const updated = { ...prev };
        delete updated[article.id];
        return updated;
      });
      return;
    }

    setSummarizing(prev => ({ ...prev, [article.id]: true }));

    try {
      const res = await axios.post(`${API}/summarize`, article);
      setSummaries(prev => ({
        ...prev,
        [article.id]: res.data.summary
      }));
    } catch {
      notify("Unable to generate summary");
    } finally {
      setSummarizing(prev => ({ ...prev, [article.id]: false }));
    }
  }

  function formatDate(date) {
    if (!date) return "Recent";
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric", month: "short", year: "numeric"
    });
  }

  return (
    <div className="app">
      <header className="header">
        <div className="brand" onClick={() => changeView("feed")}>
          <Newspaper size={30} />
          <div>
            <h1>NewsFlow</h1>
            <span>Stay informed. Stay focused.</span>
          </div>
        </div>

        <form className="search" onSubmit={handleSearch}>
          <Search size={18} />
          <input
            placeholder="Search news..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <button type="submit">Search</button>
        </form>

        <nav className="nav-actions">
          <button className={view === "feed" ? "active" : ""}
            onClick={() => changeView("feed")}>
            <Globe size={18} /> Feed
          </button>

          <button className={view === "bookmarks" ? "active" : ""}
            onClick={() => changeView("bookmarks")}>
            <Bookmark size={18} /> Saved ({bookmarks.length})
          </button>

          <button className={view === "history" ? "active" : ""}
            onClick={() => changeView("history")}>
            <History size={18} /> History
          </button>

          <button className={view === "recommended" ? "active" : ""}
            onClick={() => changeView("recommended")}>
            <Sparkles size={18} /> For You
          </button>
        </nav>
      </header>

      <div className="category-bar">
        {categories.map(cat => (
          <button key={cat}
            className={category === cat && view === "feed" ? "active" : ""}
            onClick={() => changeCategory(cat)}>
            {cat}
          </button>
        ))}
      </div>

      <main className="container">
        <section className="hero">
          <span className="eyebrow">YOUR PERSONAL NEWSROOM</span>

          <h2>
            {view === "bookmarks" ? "Saved Articles" :
             view === "history" ? "Reading History" :
             view === "recommended" ? "Recommended For You" :
             query ? `Search: ${query}` : "Discover today's stories"}
          </h2>

          <p>
            {view === "recommended" ? recommendation :
             "Explore the news that matters, without the noise."}
          </p>
        </section>

        {error && <div className="error">{error}</div>}

        <div className="news-grid">
          {articles.map(article => {
            const saved = bookmarks.some(b => b.id === article.id);

            return (
              <article className="news-card" key={article.id}>
                <div className="card-image"
                  onClick={() => setSelected(article)}>

                  {article.image ?
                    <img src={article.image} alt=""
                      loading="lazy"
                      onError={e => {
                        e.currentTarget.style.display = "none";
                      }} /> :
                    <Newspaper size={48} />
                  }

                  <span className="category-tag">{article.category}</span>
                </div>

                <div className="card-body">
                  <div className="metadata">
                    <span>{article.source || "News"}</span>
                    <span><Clock size={13} /> {formatDate(article.publishedAt)}</span>
                  </div>

                  <h3 onClick={() => setSelected(article)}>
                    {article.title}
                  </h3>

                  {summaries[article.id] ? (
                    <div className="summary">
                      <strong><Sparkles size={16} /> Smart Summary</strong>
                      <ul>
                        {summaries[article.id].map((point, i) =>
                          <li key={i}>{point}</li>
                        )}
                      </ul>
                    </div>
                  ) : (
                    <p className="description">{article.description}</p>
                  )}

                  <div className="card-actions">
                    <button className="summary-btn"
                      disabled={summarizing[article.id]}
                      onClick={() => summarize(article)}>
                      <Sparkles size={16} />
                      {summarizing[article.id] ? "Summarizing..." :
                       summaries[article.id] ? "Hide Summary" : "Summarize"}
                    </button>

                    <button
                      className={`bookmark-btn ${saved ? "saved" : ""}`}
                      title={saved ? "Remove bookmark" : "Bookmark article"}
                      onClick={() => toggleBookmark(article)}>
                      {view === "bookmarks" ? <Trash2 size={18} /> :
                        <Bookmark size={18} fill={saved ? "currentColor" : "none"} />}
                    </button>

                    <button className="read-btn"
                      onClick={() => setSelected(article)}>
                      Read <ArrowUpRight size={16} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {!loading && !error && articles.length === 0 &&
          <div className="empty">
            <Newspaper size={45} />
            <h3>No articles found</h3>
            <p>Explore the feed to discover more stories.</p>
          </div>
        }

        {loading &&
          <div className="loading">
            <Loader2 className="spinner" size={24} />
            Loading articles...
          </div>
        }

        <div ref={loader} />

        {!hasMore && articles.length > 0 &&
          <p className="end-message">You're all caught up!</p>
        }
      </main>

      {selected &&
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button className="close-btn"
              onClick={() => setSelected(null)}>
              <X size={24} />
            </button>

            {selected.image &&
              <img className="modal-image" src={selected.image} alt="" />
            }

            <div className="modal-content">
              <div className="metadata">
                {selected.source} · {formatDate(selected.publishedAt)}
              </div>

              <h2>{selected.title}</h2>
              <p>{selected.description}</p>
              <p>{selected.content?.replace(/\[\+\d+ chars\]/g, "")}</p>

              <div className="modal-actions">
                <button onClick={() => addHistory(selected)}>
                  <History size={18} /> Add to History
                </button>
                <button onClick={() => toggleBookmark(selected)}>
                  <Bookmark size={18} />
                  {bookmarks.some(b => b.id === selected.id)
                    ? "Remove Bookmark" : "Bookmark"}
                </button>
                <a href={selected.url} target="_blank" rel="noreferrer">
                  Full Article <ArrowUpRight size={18} />
                </a>
              </div>
            </div>
          </div>
        </div>
      }

      {toast && <div className="toast">{toast}</div>}

      <footer>NewsFlow · Powered by NewsAPI</footer>
    </div>
  );
}

export default App;
