
import React, { useState } from 'react';
import './index.css';

const POPULAR = ["hello", "love", "book", "friend", "success", "happy"];
const DAILY = ["serendipity", "resilience", "curious", "harmony", "gratitude", "wisdom", "courage"];

const loadList = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
};

const storeList = (key, list) => {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Storage unavailable.
  }
};

const App = () => {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recent, setRecent] = useState(() => loadList("recent"));
  const [favourites, setFavourites] = useState(() => loadList("favourites"));

  const wordOfTheDay = DAILY[new Date().getDate() % DAILY.length];

  const handleSearch = async (term = query) => {
    const word = term.trim().toLowerCase();

    if (loading) return;

    if (!word) {
      setError("Please enter a word to begin your search.");
      return;
    }

    setQuery(word);
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
        { signal: AbortSignal.timeout(10000) }
      );

      if (response.status === 404) {
        setError(`No definitions found for "${word}". Please check the spelling.`);
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to fetch the word.");
      }

      const data = await response.json();
      setResult(data);

      const list = [word, ...recent.filter((w) => w !== word)].slice(0, 8);
      setRecent(list);
      storeList("recent", list);

    } catch (err) {
      setError(
        err.name === "TimeoutError"
          ? "The request took too long. Please try again."
          : "Unable to fetch the word. Check your internet connection and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleSearch();
  };

  const toggleFavourite = (word) => {
    const list = favourites.includes(word)
      ? favourites.filter((w) => w !== word)
      : [word, ...favourites];

    setFavourites(list);
    storeList("favourites", list);
  };

  const speak = (word) => {
    if (!window.speechSynthesis) {
      setError("Audio is not supported in this browser.");
      return;
    }

    window.speechSynthesis.cancel();

    const voice = new SpeechSynthesisUtterance(word);
    voice.lang = "en-US";
    window.speechSynthesis.speak(voice);
  };

  const handlePlay = (word, audioUrl) => {
    if (!audioUrl) {
      speak(word);
      return;
    }

    new Audio(audioUrl).play().catch(() => speak(word));
  };

  const word = result?.[0]?.word;

  const phonetics =
    result?.flatMap((entry) => entry.phonetics || []) || [];

  const phoneticText =
    result?.[0]?.phonetic || phonetics.find((p) => p.text)?.text;

  const audio = phonetics.find((p) => p.audio)?.audio;

  const meanings =
    result?.flatMap((entry) => entry.meanings || []) || [];

  const chips = (words) => (
    <div className="chips">
      {words.map((w) => (
        <button
          key={w}
          type="button"
          className="chip"
          onClick={() => handleSearch(w)}
        >
          {w}
        </button>
      ))}
    </div>
  );

  return (
    <div className="app">

      {/* HEADER AND HERO SECTION */}

      <header className="hero">
        <nav className="navbar">
          <a href="#" className="brand">
            <span className="brand-icon">W</span>
            WordWise<span className="brand-dot">.</span>
          </a>

          <div className="nav-links">
            <a href="#home">Home</a>
            <a href="#popular">Explore Words</a>
            <a href="#saved">My Vocabulary</a>
          </div>

          <a href="#search" className="nav-btn">
            Get Started
          </a>
        </nav>

        <div className="hero-content" id="home">
          <span className="eyebrow">
            YOUR PERSONAL ENGLISH DICTIONARY
          </span>

          <h1>
            Discover the power <br />
            of <span>every word.</span>
          </h1>

          <p>
            Expand your vocabulary, discover new meanings,
            improve your pronunciation and express yourself
            with confidence.
          </p>

          <form
            className="search-row"
            id="search"
            onSubmit={handleSubmit}
          >
            <span className="search-icon">⌕</span>

            <input
              type="search"
              value={query}
              placeholder="Search for a word..."
              aria-label="Word to search"
              onChange={(e) => setQuery(e.target.value)}
            />

            <button
              className="search-btn"
              type="submit"
              disabled={loading}
            >
              {loading ? "Searching..." : "Search Word"}
            </button>
          </form>

          <div className="popular-searches">
            <span>Popular searches:</span>
            {chips(POPULAR)}
          </div>
        </div>

        <div className="hero-bottom">
          <span>Learn something new every day.</span>
          <span>Words open new possibilities. ↗</span>
        </div>
      </header>

      {/* MAIN CONTENT */}

      <main className="main-content">

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        {/* LOADING */}

        {loading && (
          <div className="loading-card">
            <div className="spinner"></div>
            <h3>Discovering your word...</h3>
            <p>Please wait while we find its meaning.</p>
          </div>
        )}

        {/* SEARCH RESULT */}

        {result && !loading && (
          <section className="result-section card">
            <div className="section-heading">
              <div>
                <span className="label">DICTIONARY RESULT</span>
                <h2>Your word discovery</h2>
              </div>
              <span className="result-tag">English</span>
            </div>

            <div className="word-row">
              <div>
                <h2 className="result-word">{word}</h2>
                <p className="phonetic">
                  {phoneticText || "Pronunciation unavailable"}
                </p>
              </div>

              <div className="actions">
                <button
                  className="round-btn star"
                  onClick={() => toggleFavourite(word)}
                  aria-label="Save word"
                  aria-pressed={favourites.includes(word)}
                  title="Save word"
                >
                  {favourites.includes(word) ? "★" : "☆"}
                </button>

                <button
                  className="round-btn"
                  onClick={() => handlePlay(word, audio)}
                  aria-label="Play pronunciation"
                  title="Listen to pronunciation"
                >
                  🔊
                </button>
              </div>
            </div>

            {meanings.map((meaning, i) => {
              const synonyms = [
                ...new Set(meaning.synonyms || [])
              ].slice(0, 8);

              const antonyms = [
                ...new Set(meaning.antonyms || [])
              ].slice(0, 8);

              return (
                <div key={i} className="meaning">
                  <h3>{meaning.partOfSpeech}</h3>

                  <ol>
                    {meaning.definitions.slice(0, 5).map((d, j) => (
                      <li key={j}>
                        <p>{d.definition}</p>

                        {d.example && (
                          <blockquote>
                            "{d.example}"
                          </blockquote>
                        )}
                      </li>
                    ))}
                  </ol>

                  {synonyms.length > 0 && (
                    <div className="word-group">
                      <span className="label">Synonyms</span>
                      {chips(synonyms)}
                    </div>
                  )}

                  {antonyms.length > 0 && (
                    <div className="word-group">
                      <span className="label">Antonyms</span>
                      {chips(antonyms)}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        )}

        {/* EMPTY STATE */}

        {!result && !loading && (
          <section className="welcome-section">
            <div className="welcome-text">
              <span className="label">WELCOME TO WORDWISE</span>
              <h2>Every word has a story.</h2>
              <p>
                Search for any English word and uncover its
                definition, pronunciation, synonyms, antonyms
                and real-world examples.
              </p>
            </div>

            <div className="welcome-icon">
              Aa
            </div>
          </section>
        )}

        {/* WORD OF THE DAY */}

        {!result && (
          <section className="daily-section">
            <div className="daily-content">
              <span className="label">YOUR DAILY DOSE OF KNOWLEDGE</span>
              <h2>Word of the Day</h2>
              <p>
                Make every day an opportunity to learn
                something new.
              </p>

              <div className="daily-word">
                <h3>{wordOfTheDay}</h3>
                <span>✦ Today's vocabulary pick</span>
              </div>

              <button
                className="pill-btn"
                onClick={() => handleSearch(wordOfTheDay)}
              >
                Discover its meaning →
              </button>
            </div>

            <div className="daily-decoration">W</div>
          </section>
        )}

        {/* POPULAR WORDS */}

        <section className="explore-section" id="popular">
          <div className="section-heading">
            <div>
              <span className="label">BUILD YOUR VOCABULARY</span>
              <h2>Explore popular words</h2>
              <p>Start discovering new words and their meanings.</p>
            </div>
          </div>

          {chips(POPULAR)}
        </section>

        {/* SAVED WORDS AND HISTORY */}

        <section className="vocabulary-section" id="saved">
          <div className="section-heading">
            <div>
              <span className="label">YOUR PERSONAL COLLECTION</span>
              <h2>My Vocabulary</h2>
              <p>Keep track of words you have discovered.</p>
            </div>
          </div>

          <div className="vocabulary-grid">
            <div className="vocabulary-card">
              <div className="vocabulary-icon">★</div>
              <h3>Saved Words</h3>
              <p>Your favourite words, all in one place.</p>

              <span className="count">
                {favourites.length} saved words
              </span>

              {favourites.length > 0 ? (
                chips(favourites)
              ) : (
                <p className="empty-message">
                  Your collection is empty. Save a word to see it here.
                </p>
              )}
            </div>

            <div className="vocabulary-card">
              <div className="vocabulary-icon">↺</div>
              <h3>Recent Searches</h3>
              <p>Quickly revisit your recently searched words.</p>

              <span className="count">
                {recent.length} recent words
              </span>

              {recent.length > 0 ? (
                chips(recent)
              ) : (
                <p className="empty-message">
                  Your search history will appear here.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* LEARNING SECTION */}

        <section className="learning-section">
          <span className="label">THE WORDWISE EXPERIENCE</span>
          <h2>Learn. Discover. Communicate.</h2>

          <div className="features-grid">
            <div className="feature">
              <span>01</span>
              <h3>Discover meanings</h3>
              <p>
                Understand words with clear definitions
                and helpful explanations.
              </p>
            </div>

            <div className="feature">
              <span>02</span>
              <h3>Improve pronunciation</h3>
              <p>
                Listen to word pronunciations and
                become more confident when speaking.
              </p>
            </div>

            <div className="feature">
              <span>03</span>
              <h3>Grow your vocabulary</h3>
              <p>
                Explore synonyms, antonyms and examples
                to strengthen your English.
              </p>
            </div>
          </div>
        </section>

      </main>

      {/* FOOTER */}

      
<footer className="footer">
  <div className="footer-top">
    <div className="footer-info">
      <a href="#home" className="brand footer-brand">
        <span className="brand-icon">W</span>
        WordWise<span className="brand-dot">.</span>
      </a>

      <p>
        Discover new words. Improve your language.
        Express yourself better.
      </p>
    </div>

    <div className="footer-links">
      <a href="#home">Home</a>
      <a href="#popular">Explore Words</a>
      <a href="#saved">My Vocabulary</a>
    </div>

    <div className="footer-social">
      <span className="label">CONNECT WITH ME</span>
      <a
        href="https://github.com/ayo9995"
        target="_blank"
        rel="noopener noreferrer"
        className="github-link"
      >
        <span>⌘</span> GitHub Profile ↗
      </a>
    </div>
  </div>

  <div className="footer-bottom">
    <span>
      © {new Date().getFullYear()} WordWise. All rights reserved.
    </span>

    <span>
      Powered by the{" "}
      <a
        href="https://dictionaryapi.dev/"
        target="_blank"
        rel="noreferrer"
      >
        Free Dictionary API
      </a>
    </span>

    <span className="built-by">
      Built by <strong>Aremu Shaban Ayomide</strong>
    </span>
  </div>
</footer>

    </div>
  );
};

export default App;
