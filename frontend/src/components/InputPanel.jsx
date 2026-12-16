import React, { useState } from "react";
import {
  Sparkles,
  Send,
  Layers,
  MessageSquareText,
  Plus,
  Trash2,
  FlaskConical,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import { SAMPLE_REVIEWS, BATCH_BENCHMARK_PRESET } from "../data/samples.js";

export default function InputPanel({
  onPredictSingle,
  onEvaluateBatch,
  isLoading,
  error,
}) {
  const [mode, setMode] = useState("single");
  const [text, setText] = useState("");
  const [trueLabel, setTrueLabel] = useState(null);

  const [batchItems, setBatchItems] = useState([
    { id: 1, text: "", true_label: 1 },
    { id: 2, text: "", true_label: 0 },
  ]);

  const handleSingleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim() || isLoading) return;
    onPredictSingle(text.trim(), trueLabel);
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      if (text.trim() && !isLoading) {
        onPredictSingle(text.trim(), trueLabel);
      }
    }
  };

  const applySample = (sample) => {
    setMode("single");
    setText(sample.text);
    setTrueLabel(sample.trueLabel);
  };

  const addBatchRow = () => {
    setBatchItems((prev) => [
      ...prev,
      { id: Date.now(), text: "", true_label: 1 },
    ]);
  };

  const removeBatchRow = (id) => {
    if (batchItems.length <= 1) return;
    setBatchItems((prev) => prev.filter((item) => item.id !== id));
  };

  const updateBatchRow = (id, patch) => {
    setBatchItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const loadPresetBatch = () => {
    setBatchItems(
      BATCH_BENCHMARK_PRESET.map((item, idx) => ({
        id: Date.now() + idx,
        text: item.text,
        true_label: item.true_label,
      }))
    );
  };

  const handleBatchSubmit = (e) => {
    e.preventDefault();
    const valid = batchItems
      .map((item) => ({
        text: item.text.trim(),
        true_label: item.true_label,
      }))
      .filter((item) => item.text.length > 0);

    if (valid.length === 0 || isLoading) return;
    onEvaluateBatch(valid);
  };

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <section className="card">
      <div className="card-header">
        <div className="card-title-group">
          <div className="card-icon">
            <MessageSquareText size={18} />
          </div>
          <div>
            <h2 className="card-title">Sentiment Input Studio</h2>
            <p className="card-subtitle">
              Enter a movie review or batch of inputs to run live inference and view evaluation accuracy metrics
            </p>
          </div>
        </div>

        <div className="segmented" role="tablist" aria-label="Input mode">
          <button
            type="button"
            className={`seg-btn ${mode === "single" ? "active" : ""}`}
            onClick={() => setMode("single")}
          >
            <Sparkles size={14} />
            Single Input
          </button>
          <button
            type="button"
            className={`seg-btn ${mode === "batch" ? "active" : ""}`}
            onClick={() => setMode("batch")}
          >
            <Layers size={14} />
            Batch Evaluation
          </button>
        </div>
      </div>

      {mode === "single" ? (
        <form onSubmit={handleSingleSubmit}>
          <textarea
            className="review-textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Write or paste a movie review here (e.g., 'The cinematography was breathtaking and the performances felt deeply authentic...'). Press Ctrl+Enter to evaluate."
            aria-label="Movie review text"
          />

          <div className="input-controls-row">
            <div className="ground-truth-group">
              <span className="control-label">Expected Label (for live accuracy):</span>
              <div className="segmented">
                <button
                  type="button"
                  className={`seg-btn ${trueLabel === null ? "active" : ""}`}
                  onClick={() => setTrueLabel(null)}
                >
                  Auto / Unknown
                </button>
                <button
                  type="button"
                  className={`seg-btn pos ${trueLabel === 1 ? "active" : ""}`}
                  onClick={() => setTrueLabel(1)}
                >
                  Positive (1)
                </button>
                <button
                  type="button"
                  className={`seg-btn neg ${trueLabel === 0 ? "active" : ""}`}
                  onClick={() => setTrueLabel(0)}
                >
                  Negative (0)
                </button>
              </div>
            </div>

            <div className="action-buttons">
              <span className="mono" style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
                {wordCount} {wordCount === 1 ? "word" : "words"}
              </span>
              {text && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setText("");
                    setTrueLabel(null);
                  }}
                >
                  <RotateCcw size={15} />
                  Clear
                </button>
              )}
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!text.trim() || isLoading}
              >
                {isLoading ? (
                  <>
                    <span className="spinner" />
                    Evaluating...
                  </>
                ) : (
                  <>
                    <Send size={15} />
                    Analyze &amp; Evaluate
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="samples-bar">
            <span className="control-label">Try labeled samples:</span>
            {SAMPLE_REVIEWS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                className="sample-chip"
                onClick={() => applySample(sample)}
              >
                <span className={sample.trueLabel === 1 ? "dot-pos" : "dot-neg"} />
                {sample.label}
              </button>
            ))}
          </div>
        </form>
      ) : (
        <form onSubmit={handleBatchSubmit}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "12px",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <span className="card-subtitle">
              Evaluate multiple labeled inputs at once to compute batch Accuracy, F1, and Confusion Matrix.
            </span>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={loadPresetBatch}
            >
              <FlaskConical size={15} />
              Load 6 Labeled IMDB Samples
            </button>
          </div>

          <div className="batch-list">
            {batchItems.map((item, idx) => (
              <div className="batch-row" key={item.id}>
                <input
                  type="text"
                  className="batch-input"
                  value={item.text}
                  onChange={(e) =>
                    updateBatchRow(item.id, { text: e.target.value })
                  }
                  placeholder={`Review #${idx + 1}...`}
                />
                <div className="segmented">
                  <button
                    type="button"
                    className={`seg-btn ${item.true_label === null ? "active" : ""}`}
                    onClick={() => updateBatchRow(item.id, { true_label: null })}
                    style={{ padding: "6px 10px", fontSize: "0.76rem" }}
                  >
                    None
                  </button>
                  <button
                    type="button"
                    className={`seg-btn pos ${item.true_label === 1 ? "active" : ""}`}
                    onClick={() => updateBatchRow(item.id, { true_label: 1 })}
                    style={{ padding: "6px 10px", fontSize: "0.76rem" }}
                  >
                    Pos
                  </button>
                  <button
                    type="button"
                    className={`seg-btn neg ${item.true_label === 0 ? "active" : ""}`}
                    onClick={() => updateBatchRow(item.id, { true_label: 0 })}
                    style={{ padding: "6px 10px", fontSize: "0.76rem" }}
                  >
                    Neg
                  </button>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => removeBatchRow(item.id)}
                  disabled={batchItems.length <= 1}
                  aria-label="Remove row"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>

          <div className="input-controls-row">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={addBatchRow}
            >
              <Plus size={15} />
              Add Input Row
            </button>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={
                isLoading || batchItems.every((i) => !i.text.trim())
              }
            >
              {isLoading ? (
                <>
                  <span className="spinner" />
                  Running Batch...
                </>
              ) : (
                <>
                  <Send size={15} />
                  Run Batch Evaluation
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="error-alert" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}
    </section>
  );
}
