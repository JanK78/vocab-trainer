import React, { useMemo, useState } from "react";

const DEFAULT_DECK_TEXT = `Hund = dog
Katze = cat
Haus = house
Baum = tree
Buch = book`;

const MAX_APPEARANCES = 5;

function normalize(text) {
  return text.trim().toLowerCase();
}

function parseDeck(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, idx) => {
      let parts;

      if (line.includes("=")) {
        parts = line.split("=");
      } else if (line.includes(",")) {
        parts = line.split(",");
      } else {
        return {
          error: `Line ${idx + 1} is invalid. Use: word = translation or word,translation`,
        };
      }

      if (parts.length < 2) {
        return {
          error: `Line ${idx + 1} is invalid. Use: word = translation or word,translation`,
        };
      }

      const q = parts[0].trim();
      const a = parts.slice(1).join(parts[0] && line.includes(",") ? "," : "=").trim();

      if (!q || !a) {
        return {
          error: `Line ${idx + 1} is invalid. Use: word = translation or word,translation`,
        };
      }

      return {
        id: `${q}-${a}-${idx}`,
        q,
        a,
        appearances: 1,
      };
    });
}

export default function App() {
  const [deckText, setDeckText] = useState(DEFAULT_DECK_TEXT);
  const [cards, setCards] = useState([]);
  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [checked, setChecked] = useState(false);
  const [sessionStarted, setSessionStarted] = useState(false);
  const [sessionDone, setSessionDone] = useState(false);
  const [deckLoaded, setDeckLoaded] = useState(false);

  const parsedPreview = useMemo(() => parseDeck(deckText), [deckText]);
  const previewErrors = parsedPreview.filter((item) => item.error);
  const validPreviewCards = parsedPreview.filter((item) => !item.error);

  const current = queue[index];

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      if (typeof text === "string") {
        setDeckText(text);
      }
    };
    reader.readAsText(file);
  };

  const loadDeck = () => {
    const parsed = parseDeck(deckText);
    const errors = parsed.filter((item) => item.error);

    if (errors.length > 0) {
      setFeedback(errors[0].error);
      setSessionStarted(false);
      setDeckLoaded(false);
      return;
    }

    const loadedCards = parsed.map((item) => ({ ...item }));
    setCards(loadedCards);
    setQueue(loadedCards.sort(() => Math.random() - 0.5));
    setIndex(0);
    setAnswer("");
    setFeedback("");
    setChecked(false);
    setSessionDone(false);
    setSessionStarted(false);
    setDeckLoaded(true);
  };

  const startSession = () => {
    if (queue.length === 0) return;
    setIndex(0);
    setAnswer("");
    setFeedback("");
    setChecked(false);
    setSessionDone(false);
    setSessionStarted(true);
  };

  const checkAnswer = () => {
    if (!current || checked) return;

    const acceptedAnswers = current.a.split("|").map((item) => normalize(item));
const isCorrect = acceptedAnswers.includes(normalize(answer));

    if (isCorrect) {
      setFeedback("Correct");
      setChecked(true);
      return;
    }

    const remainingSlots = MAX_APPEARANCES - current.appearances;
    const addCount = Math.max(0, Math.min(2, remainingSlots));
    const updatedAppearances = current.appearances + addCount;
    const updatedCard = { ...current, appearances: updatedAppearances };

    const newQueue = [...queue];
    newQueue[index] = updatedCard;

    for (let i = 0; i < addCount; i++) {
      newQueue.splice(index + 2 + i, 0, {
        ...current,
        id: `${current.id}-retry-${current.appearances}-${i}-${newQueue.length}`,
        appearances: updatedAppearances,
      });
    }

    setQueue(newQueue);
    setFeedback(
      addCount > 0
        ? `Sorry, the correct answer is: "${current.a}"`
        : `Incorrect. Correct answer: ${current.a}. Max of ${MAX_APPEARANCES} appearances reached`
    );
    setChecked(true);
  };

  const goNext = () => {
    if (!current) return;

    if (index < queue.length - 1) {
      setIndex(index + 1);
      setAnswer("");
      setFeedback("");
      setChecked(false);
      return;
    }

    setSessionDone(true);
    setSessionStarted(false);
    setFeedback("");
    setChecked(false);
  };

  const resetSession = () => {
    setQueue(cards.map((c) => ({ ...c, appearances: 1 })));
    setIndex(0);
    setAnswer("");
    setFeedback("");
    setChecked(false);
    setSessionDone(false);
    setSessionStarted(false);
    setDeckLoaded(cards.length > 0);
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f1f5f9", padding: "20px" }}>
      <div style={{ maxWidth: "900px", margin: "0 auto" }}>
        <div
          style={{
            background: "white",
            borderRadius: "24px",
            padding: "24px",
            boxShadow: "0 4px 18px rgba(0,0,0,0.08)",
          }}
        >
          <div style={{ marginBottom: "24px", textAlign: "center" }}>
            <h1 style={{ color: "#2563eb", fontWeight: 900, fontSize: "48px", margin: 0 }}>
              Vocabulary Trainer
            </h1>
            <p style={{ marginTop: "12px", fontSize: "18px", color: "#475569" }}>
              Paste your deck in the format <b>word = translation</b> or <b>word,translation</b>, then start studying.
            </p>
          </div>

          {!deckLoaded && (
            <div style={{ maxWidth: "700px", margin: "0 auto" }}>
              <label
                style={{
                  display: "block",
                  marginBottom: "10px",
                  fontSize: "16px",
                  fontWeight: 700,
                  color: "#334155",
                }}
              >
                Deck input
              </label>

              <textarea
                value={deckText}
                onChange={(e) => setDeckText(e.target.value)}
                placeholder={"Hund = dog\nKatze = cat"}
                style={{
                  width: "100%",
                  minHeight: "260px",
                  borderRadius: "16px",
                  border: "2px solid #cbd5e1",
                  padding: "16px",
                  fontSize: "18px",
                  lineHeight: 1.6,
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />

              <input
                type="file"
                accept=".csv,.txt"
                onChange={handleFileUpload}
                style={{ marginTop: "12px", fontSize: "16px" }}
              />

              <div style={{ marginTop: "16px", display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
                <button
                  onClick={loadDeck}
                  style={{
                    background: "#2563eb",
                    color: "white",
                    fontWeight: 700,
                    fontSize: "16px",
                    padding: "12px 20px",
                    border: "none",
                    borderRadius: "14px",
                    cursor: "pointer",
                  }}
                >
                  Load deck
                </button>

                <button
                  onClick={() => setDeckText(DEFAULT_DECK_TEXT)}
                  style={{
                    background: "#d1d5db",
                    color: "black",
                    fontWeight: 700,
                    fontSize: "16px",
                    padding: "12px 20px",
                    border: "none",
                    borderRadius: "14px",
                    cursor: "pointer",
                  }}
                >
                  Load example
                </button>
              </div>

              <div
                style={{
                  marginTop: "20px",
                  background: "#f8fafc",
                  borderRadius: "16px",
                  padding: "16px",
                  fontSize: "15px",
                  color: "#334155",
                }}
              >
                <div style={{ fontWeight: 700 }}>Preview</div>
                <div style={{ marginTop: "8px" }}>Valid cards: {validPreviewCards.length}</div>
                {previewErrors.length > 0 && (
                  <div style={{ marginTop: "8px", color: "#dc2626", fontWeight: 700 }}>
                    {previewErrors[0].error}
                  </div>
                )}
                <div style={{ marginTop: "8px", color: "#64748b" }}>
                  Wrong answers are asked 2 more times, but never more than {MAX_APPEARANCES} appearances total per card.
                </div>
              </div>
            </div>
          )}

          {deckLoaded && !sessionStarted && !sessionDone && (
            <div style={{ minHeight: "320px", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center" }}>
              <div style={{ fontSize: "32px", fontWeight: 900, color: "#1e293b" }}>Deck ready</div>
              <p style={{ marginTop: "10px", fontSize: "18px", color: "#475569" }}>
                {queue.length} cards loaded.
              </p>

              <div style={{ marginTop: "20px", display: "flex", gap: "12px", flexWrap: "wrap", justifyContent: "center" }}>
                <button
                  onClick={startSession}
                  style={{
                    background: "#2563eb",
                    color: "white",
                    fontWeight: 700,
                    fontSize: "18px",
                    padding: "14px 24px",
                    border: "none",
                    borderRadius: "14px",
                    cursor: "pointer",
                  }}
                >
                  Start
                </button>

                <button
                  onClick={() => setDeckLoaded(false)}
                  style={{
                    background: "#d1d5db",
                    color: "black",
                    fontWeight: 700,
                    fontSize: "18px",
                    padding: "14px 24px",
                    border: "none",
                    borderRadius: "14px",
                    cursor: "pointer",
                  }}
                >
                  Edit deck
                </button>
              </div>
            </div>
          )}

          {sessionStarted && current && (
            <div style={{ maxWidth: "700px", margin: "0 auto", minHeight: "420px", display: "flex", flexDirection: "column" }}>
              <div style={{ marginBottom: "24px", display: "flex", justifyContent: "space-between", fontSize: "16px", color: "#64748b", fontWeight: 700 }}>
                <span>Card {index + 1} / {queue.length}</span>
                <span>Max per card: {MAX_APPEARANCES}</span>
              </div>

              <div
                style={{
                  marginBottom: "24px",
                  borderRadius: "24px",
                  background: "#eef2ff",
                  padding: "28px",
                  textAlign: "center",
                }}
              >
                <div style={{ color: "#7c3aed", fontWeight: 800, fontSize: "16px", textTransform: "uppercase", letterSpacing: "0.2em" }}>
                  Translate
                </div>

                <div
                  style={{
                    marginTop: "16px",
                    fontSize: "72px",
                    fontWeight: 900,
                    color: "#4338ca",
                    whiteSpace: "pre-line",
                    maxWidth: "600px",
                    lineHeight: 1.25,
                    marginInline: "auto",
                    textAlign: "center",
                  }}
                >
                  {current.q}
                </div>
              </div>

              <input
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !checked) checkAnswer();
                  if (e.key === "Enter" && checked) goNext();
                }}
                placeholder="Type your answer"
                autoFocus
                style={{
                  width: "100%",
                  padding: "16px",
                  fontSize: "28px",
                  fontWeight: 800,
                  border: "2px solid #94a3b8",
                  borderRadius: "14px",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />

              <div style={{ marginTop: "16px", display: "flex", gap: "12px" }}>
              <button
  onClick={() => {
    setSessionStarted(false);
    setSessionDone(false);
    setAnswer("");
    setFeedback("");
    setChecked(false);
  }}
  style={{
    background: "#ef4444",
    color: "white",
    fontWeight: 700,
    fontSize: "18px",
    padding: "12px 22px",
    border: "none",
    borderRadius: "14px",
    cursor: "pointer",
  }}
>
  Stop
</button>
                <button
                  onClick={checkAnswer}
                  disabled={checked}
                  style={{
                    background: checked ? "#93c5fd" : "#2563eb",
                    color: "white",
                    fontWeight: 700,
                    fontSize: "18px",
                    padding: "12px 22px",
                    border: "none",
                    borderRadius: "14px",
                    cursor: checked ? "not-allowed" : "pointer",
                    opacity: checked ? 0.6 : 1,
                  }}
                >
                  Check
                </button>

                <button
                  onClick={goNext}
                  disabled={!checked}
                  style={{
                    background: !checked ? "#e5e7eb" : "#9ca3af",
                    color: "black",
                    fontWeight: 700,
                    fontSize: "18px",
                    padding: "12px 22px",
                    border: "none",
                    borderRadius: "14px",
                    cursor: !checked ? "not-allowed" : "pointer",
                    opacity: !checked ? 0.6 : 1,
                  }}
                >
                  Next
                </button>
              </div>

              <div
                style={{
                  marginTop: "20px",
                  minHeight: "56px",
                  borderRadius: "16px",
                  padding: "16px",
                  fontSize: "22px",
                  fontWeight: 900,
                  background: feedback.startsWith("Correct")
                    ? "#dcfce7"
                    : feedback.startsWith("Incorrect")
                    ? "#fee2e2"
                    : "#f8fafc",
                  color: feedback.startsWith("Correct")
                    ? "#15803d"
                    : feedback.startsWith("Incorrect")
                    ? "#b91c1c"
                    : "#334155",
                }}
              >
                {feedback || "Type your answer and press Check."}
              </div>
            </div>
          )}

          {sessionDone && (
            <div style={{ minHeight: "320px", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center" }}>
              <div style={{ fontSize: "32px", fontWeight: 900, color: "#1e293b" }}>
                Session complete
              </div>
              <p style={{ marginTop: "10px", fontSize: "18px", color: "#475569" }}>
                You reached the end of the queue.
              </p>

              <div style={{ marginTop: "20px", display: "flex", gap: "12px", flexWrap: "wrap", justifyContent: "center" }}>
                <button
                  onClick={resetSession}
                  style={{
                    background: "#2563eb",
                    color: "white",
                    fontWeight: 700,
                    fontSize: "18px",
                    padding: "12px 22px",
                    border: "none",
                    borderRadius: "14px",
                    cursor: "pointer",
                  }}
                >
                  Restart
                </button>

                <button
                  onClick={() => setDeckLoaded(false)}
                  style={{
                    background: "#d1d5db",
                    color: "black",
                    fontWeight: 700,
                    fontSize: "18px",
                    padding: "12px 22px",
                    border: "none",
                    borderRadius: "14px",
                    cursor: "pointer",
                  }}
                >
                  New deck
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}