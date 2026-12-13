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
    // Storage is blocked: the list still works until the page is closed.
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
      setError("Please enter a word.");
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
        setError(`No definitions found for "${word}". Check the spelling.`);
        return;
      }
      if (!response.ok) {
        throw new Error("Failed to fetch the word.");
      }
      const data = await response.json();
      setResult(data);

      const list = [word, ...recent.filter((w) => w !== word)].slice(0, 6);
      setRecent(list);
      storeList("recent", list);
    } catch (err) {
      setError("Error fetching the word. Please check your internet and try again.");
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

  const word = result?.[0].word;
  const phonetics = result?.flatMap((entry) => entry.phonetics || []) || [];
  const phoneticText = result?.[0].phonetic || phonetics.find((p) => p.text)?.text;
  const audio = phonetics.find((p) => p.audio)?.audio;
  const meanings = result?.flatMap((entry) => entry.meanings || []) || [];

  const chips = (words) => (
    <div className="chips">
      {words.map((w) => (
        <button key={w} type="button" className="chip" onClick={() => handleSearch(w)}>
          {w}
        </button>
      ))}
    </div>
  );

  return (
    <div className="container">
      <header className="hero">
        <h1>WordWise</h1>
        <p>Discover meanings, pronunciation and examples</p>

        <form className="search-row" onSubmit={handleSubmit}>
          <input
            type="search"
            value={query}
            placeholder="Type a word..."
            aria-label="Word to search"
            onChange={(e) => setQuery(e.target.value)}
          />
          <button className="search-btn" type="submit" disabled={loading}>
            {loading ? "Searching..." : "Search"}
          </button>
        </form>

        {chips(POPULAR)}
      </header>

      <main>
        {error && <p className="error" role="alert">{error}</p>}

        {!result && !loading && (
          <section className="card daily">
            <span className="label">Word of the day</span>
            <h2>{wordOfTheDay}</h2>
            <button className="pill-btn" onClick={() => handleSearch(wordOfTheDay)}>
              See meaning →
            </button>
          </section>
        )}

        {result && (
          <section className="card result">
            <div className="word-row">
              <div>
                <h2>{word}</h2>
                <p className="phonetic">{phoneticText}</p>
              </div>
              <div className="actions">
                <button
                  className="round-btn star"
                  onClick={() => toggleFavourite(word)}
                  aria-label="Save word"
                  aria-pressed={favourites.includes(word)}
                >
                  {favourites.includes(word) ? "★" : "☆"}
                </button>
                <button
                  className="round-btn"
                  onClick={() => handlePlay(word, audio)}
                  aria-label="Play pronunciation"
                >
                  🔊
                </button>
              </div>
            </div>

            {meanings.map((meaning, i) => {
              const synonyms = [...new Set(meaning.synonyms || [])].slice(0, 6);
              const antonyms = [...new Set(meaning.antonyms || [])].slice(0, 6);

              return (
                <div key={i} className="meaning">
                  <h3>{meaning.partOfSpeech}</h3>
                  <ol>
                    {meaning.definitions.slice(0, 5).map((d, j) => (
                      <li key={j}>
                        {d.definition}
                        {d.example && <blockquote>"{d.example}"</blockquote>}
                      </li>
                    ))}
                  </ol>
                  {synonyms.length > 0 && (
                    <>
                      <span className="label">Synonyms</span>
                      {chips(synonyms)}
                    </>
                  )}
                  {antonyms.length > 0 && (
                    <>
                      <span className="label">Antonyms</span>
                      {chips(antonyms)}
                    </>
                  )}
                </div>
              );
            })}
          </section>
        )}

        {(favourites.length > 0 || recent.length > 0) && (
          <section className="card">
            {favourites.length > 0 && (
              <>
                <span className="label">Saved words</span>
                {chips(favourites)}
              </>
            )}
            {recent.length > 0 && (
              <>
                <span className="label">Recent searches</span>
                {chips(recent)}
              </>
            )}
          </section>
        )}
      </main>

      <footer>
        WordWise is a simple English dictionary, powered by the{" "}
        <a href="https://dictionaryapi.dev/" target="_blank" rel="noreferrer">
          Free Dictionary API
        </a>.
      </footer>
    </div>
  );
};

export default App;
