import React, { useEffect, useRef, useState } from "react";
import Header from "./components/Header.jsx";
import InputPanel from "./components/InputPanel.jsx";
import PredictionComparison from "./components/PredictionComparison.jsx";
import EvaluationResults from "./components/EvaluationResults.jsx";
import { formatPercent } from "./utils/metrics.js";

export default function App() {
  const [health, setHealth] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [history, setHistory] = useState([]);
  const [latestResult, setLatestResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const resultsRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      try {
        const [healthRes, metricsRes] = await Promise.all([
          fetch("/api/health"),
          fetch("/api/metrics"),
        ]);
        if (healthRes.ok && active) {
          setHealth(await healthRes.json());
        }
        if (metricsRes.ok && active) {
          setMetrics(await metricsRes.json());
        }
      } catch (err) {
        if (active) {
          setError(
            "Unable to connect to the FastAPI backend on port 8000. Make sure the backend server is running."
          );
        }
      }
    }

    loadInitialData();
    return () => {
      active = false;
    };
  }, []);

  const scrollToResults = () => {
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  const handlePredictSingle = async (text, trueLabel) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, true_label: trueLabel }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.detail || "Prediction request failed.");
      }

      if (payload.benchmark_metrics) {
        setMetrics(payload.benchmark_metrics);
      }

      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ...payload,
      };

      setLatestResult(entry);
      setHistory((prev) => [entry, ...prev]);
      scrollToResults();
    } catch (err) {
      setError(err.message || "Failed to evaluate input.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEvaluateBatch = async (items) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/evaluate-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.detail || "Batch evaluation failed.");
      }

      if (payload.benchmark_metrics) {
        setMetrics(payload.benchmark_metrics);
      }

      const newEntries = (payload.results || []).map((res, idx) => ({
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        ...res,
      }));

      if (newEntries.length > 0) {
        setLatestResult(newEntries[0]);
        setHistory((prev) => [...newEntries.slice().reverse(), ...prev]);
        scrollToResults();
      }
    } catch (err) {
      setError(err.message || "Failed to evaluate batch inputs.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateTruth = (entryId, nextTruth) => {
    const syncPredictionCorrectness = (item) => {
      const updatedPreds = {};
      for (const key of ["pretrained_bert", "scratch_bert"]) {
        const pred = item.predictions[key];
        updatedPreds[key] = {
          ...pred,
          is_correct:
            nextTruth === null ? null : pred.predicted_label === nextTruth,
        };
      }
      return {
        ...item,
        true_label: nextTruth,
        true_class:
          nextTruth === null ? null : nextTruth === 1 ? "Positive" : "Negative",
        predictions: updatedPreds,
      };
    };

    setHistory((prev) =>
      prev.map((item) =>
        item.id === entryId ? syncPredictionCorrectness(item) : item
      )
    );
    setLatestResult((prev) =>
      prev && prev.id === entryId ? syncPredictionCorrectness(prev) : prev
    );
  };

  const handleClearHistory = () => {
    setHistory([]);
    setLatestResult(null);
  };

  const preAcc = metrics?.models?.pretrained_bert?.test_accuracy;
  const scrAcc = metrics?.models?.scratch_bert?.test_accuracy;

  return (
    <div className="app-shell">
      <Header health={health} datasetName={metrics?.dataset} />

      <main className="container main-content">
        <section className="hero-section">
          <div>
            <div className="hero-eyebrow">
              IMDB Sentiment Analysis • Live Inference &amp; Benchmark Lab
            </div>
            <h2 className="hero-title">
              Compare Pretrained vs. Scratch BERT in Real Time
            </h2>
            <p className="hero-desc">
              Submit single reviews or labeled batches below to inspect side-by-side
              sentiment probabilities, model agreement, live session accuracy, and full
              IMDB test evaluation metrics.
            </p>
          </div>

          <div className="hero-quick-stats">
            <div className="mini-stat">
              <div className="mini-stat-label">Pretrained Acc</div>
              <div className="mini-stat-val tabular" style={{ color: "#22d3ee" }}>
                {formatPercent(preAcc, 2)}
              </div>
            </div>
            <div className="mini-stat">
              <div className="mini-stat-label">Scratch Acc</div>
              <div className="mini-stat-val tabular" style={{ color: "#fbbf24" }}>
                {formatPercent(scrAcc, 2)}
              </div>
            </div>
            <div className="mini-stat">
              <div className="mini-stat-label">Inputs Tested</div>
              <div className="mini-stat-val tabular">{history.length}</div>
            </div>
          </div>
        </section>

        <InputPanel
          onPredictSingle={handlePredictSingle}
          onEvaluateBatch={handleEvaluateBatch}
          isLoading={isLoading}
          error={error}
        />

        <div ref={resultsRef} style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <PredictionComparison latestResult={latestResult} metrics={metrics} />

          <EvaluationResults
            history={history}
            metrics={metrics}
            onUpdateTruth={handleUpdateTruth}
            onClearHistory={handleClearHistory}
          />
        </div>
      </main>
    </div>
  );
}
