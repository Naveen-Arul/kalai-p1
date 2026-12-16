import React from "react";
import {
  BarChart3,
  Award,
  CheckCircle2,
  XCircle,
  Trash2,
  TrendingUp,
  Info,
} from "lucide-react";
import {
  computeSessionModelMetrics,
  formatDuration,
  formatNumber,
  formatPercent,
  formatScore,
} from "../utils/metrics.js";

function AccuracyRing({ value, color, label }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(1, value || 0));
  const strokeDashoffset = circumference * (1 - pct);

  return (
    <div className="ring-wrap">
      <svg className="ring-svg" viewBox="0 0 84 84">
        <circle
          cx="42"
          cy="42"
          r={radius}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth="7"
        />
        <circle
          cx="42"
          cy="42"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: "stroke-dashoffset 0.7s cubic-bezier(0.16, 1, 0.3, 1)" }}
        />
      </svg>
      <div className="ring-center-text tabular" aria-label={label}>
        {formatPercent(value, 1)}
      </div>
    </div>
  );
}

function ConfusionMiniCard({ title, stats }) {
  const { confusion, precision, recall, f1, accuracy, labeledCount } = stats;
  return (
    <div className="cm-card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "10px",
          flexWrap: "wrap",
        }}
      >
        <strong style={{ fontSize: "0.94rem" }}>{title}</strong>
        <span className="delta-pill tabular">
          {labeledCount > 0
            ? `Acc: ${formatPercent(accuracy, 1)} • F1: ${formatScore(f1, 3)}`
            : "Mark ground truth to score"}
        </span>
      </div>

      <div className="cm-matrix">
        <div className="cm-cell good">
          <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
            True Positive (TP)
          </div>
          <div className="tabular" style={{ fontSize: "1.2rem", fontWeight: 700, color: "#6ee7b7" }}>
            {confusion.tp}
          </div>
        </div>
        <div className="cm-cell bad">
          <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
            False Positive (FP)
          </div>
          <div className="tabular" style={{ fontSize: "1.2rem", fontWeight: 700, color: "#fda4af" }}>
            {confusion.fp}
          </div>
        </div>
        <div className="cm-cell bad">
          <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
            False Negative (FN)
          </div>
          <div className="tabular" style={{ fontSize: "1.2rem", fontWeight: 700, color: "#fda4af" }}>
            {confusion.fn}
          </div>
        </div>
        <div className="cm-cell good">
          <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
            True Negative (TN)
          </div>
          <div className="tabular" style={{ fontSize: "1.2rem", fontWeight: 700, color: "#6ee7b7" }}>
            {confusion.tn}
          </div>
        </div>
      </div>

      {labeledCount > 0 && (
        <div
          style={{
            display: "flex",
            gap: "16px",
            marginTop: "12px",
            fontSize: "0.78rem",
            color: "var(--text-secondary)",
          }}
        >
          <span>
            Precision: <strong className="mono">{formatPercent(precision, 1)}</strong>
          </span>
          <span>
            Recall: <strong className="mono">{formatPercent(recall, 1)}</strong>
          </span>
          <span>
            F1: <strong className="mono">{formatScore(f1, 4)}</strong>
          </span>
        </div>
      )}
    </div>
  );
}

export default function EvaluationResults({
  history,
  metrics,
  onUpdateTruth,
  onClearHistory,
}) {
  if (!history || history.length === 0) return null;

  const preSession = computeSessionModelMetrics(history, "pretrained_bert");
  const scrSession = computeSessionModelMetrics(history, "scratch_bert");

  const agreementCount = history.filter((h) => h.agreement).length;
  const agreementRate = agreementCount / history.length;

  const preBench = metrics?.models?.pretrained_bert;
  const scrBench = metrics?.models?.scratch_bert;

  const accGap =
    preBench && scrBench
      ? (preBench.test_accuracy - scrBench.test_accuracy) * 100
      : null;
  const f1Gap =
    preBench && scrBench ? preBench.test_f1 - scrBench.test_f1 : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }} className="animate-enter">
      {/* PART 1: Live Session Input Accuracy & Evaluation Metrics */}
      <section className="card">
        <div className="card-header">
          <div className="card-title-group">
            <div className="card-icon">
              <BarChart3 size={18} />
            </div>
            <div>
              <h2 className="card-title">Your Inputs — Live Evaluation &amp; Accuracy Results</h2>
              <p className="card-subtitle">
                Computed across your {history.length} evaluated{" "}
                {history.length === 1 ? "input" : "inputs"} (
                {preSession.labeledCount} with ground-truth labels)
              </p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClearHistory}
          >
            <Trash2 size={14} />
            Reset Session
          </button>
        </div>

        <div className="eval-grid">
          <div className="kpi-box">
            <div className="kpi-label">Pretrained Session Accuracy</div>
            <div className="kpi-value tabular" style={{ color: "#22d3ee" }}>
              {preSession.labeledCount > 0
                ? formatPercent(preSession.accuracy, 1)
                : "Unlabeled"}
            </div>
            <div className="kpi-sub">
              {preSession.labeledCount > 0
                ? `${preSession.correctCount}/${preSession.labeledCount} correct • Avg conf ${formatPercent(preSession.avgConfidence, 1)}`
                : `Avg conf ${formatPercent(preSession.avgConfidence, 1)} • ${preSession.avgLatencyMs?.toFixed(1)} ms`}
            </div>
          </div>

          <div className="kpi-box">
            <div className="kpi-label">Scratch BERT Session Accuracy</div>
            <div className="kpi-value tabular" style={{ color: "#fbbf24" }}>
              {scrSession.labeledCount > 0
                ? formatPercent(scrSession.accuracy, 1)
                : "Unlabeled"}
            </div>
            <div className="kpi-sub">
              {scrSession.labeledCount > 0
                ? `${scrSession.correctCount}/${scrSession.labeledCount} correct • Avg conf ${formatPercent(scrSession.avgConfidence, 1)}`
                : `Avg conf ${formatPercent(scrSession.avgConfidence, 1)} • ${scrSession.avgLatencyMs?.toFixed(1)} ms`}
            </div>
          </div>

          <div className="kpi-box">
            <div className="kpi-label">Model Agreement Rate</div>
            <div className="kpi-value tabular" style={{ color: "#a5b4fc" }}>
              {formatPercent(agreementRate, 1)}
            </div>
            <div className="kpi-sub">
              {agreementCount} of {history.length} inputs agreed
            </div>
          </div>

          <div className="kpi-box">
            <div className="kpi-label">Avg Inference Speed</div>
            <div className="kpi-value tabular">
              {preSession.avgLatencyMs?.toFixed(0)} ms
            </div>
            <div className="kpi-sub">
              Pretrained: {preSession.avgLatencyMs?.toFixed(1)}ms • Scratch:{" "}
              {scrSession.avgLatencyMs?.toFixed(1)}ms
            </div>
          </div>
        </div>

        {preSession.labeledCount === 0 && (
          <div
            className="insight-callout"
            style={{ marginBottom: "18px", display: "flex", alignItems: "center", gap: "10px" }}
          >
            <Info size={18} style={{ flexShrink: 0, color: "#a5b4fc" }} />
            <span>
              Tip: Select <strong>Pos</strong> or <strong>Neg</strong> in the{" "}
              <em>Ground Truth</em> column below (or before submitting) to compute live accuracy, F1 score, and confusion matrix for your inputs.
            </span>
          </div>
        )}

        <div className="confusion-grid">
          <ConfusionMiniCard
            title={preBench?.display_name || "Pretrained + Fine-Tuned BERT"}
            stats={preSession}
          />
          <ConfusionMiniCard
            title={scrBench?.display_name || "BERT from Scratch"}
            stats={scrSession}
          />
        </div>

        <div className="table-wrap">
          <table className="eval-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Input Review</th>
                <th>Ground Truth</th>
                <th>Pretrained BERT</th>
                <th>Scratch BERT</th>
              </tr>
            </thead>
            <tbody>
              {history.map((item, idx) => {
                const pre = item.predictions.pretrained_bert;
                const scr = item.predictions.scratch_bert;
                const rowNum = history.length - idx;
                return (
                  <tr key={item.id}>
                    <td className="mono" style={{ color: "var(--text-muted)" }}>
                      {rowNum}
                    </td>
                    <td>
                      <div className="review-snippet" title={item.text}>
                        {item.text}
                      </div>
                    </td>
                    <td>
                      <div className="truth-inline-group">
                        <button
                          type="button"
                          className={`truth-mini-btn ${
                            item.true_label === 1 ? "active-pos" : ""
                          }`}
                          onClick={() =>
                            onUpdateTruth(item.id, item.true_label === 1 ? null : 1)
                          }
                        >
                          Pos
                        </button>
                        <button
                          type="button"
                          className={`truth-mini-btn ${
                            item.true_label === 0 ? "active-neg" : ""
                          }`}
                          onClick={() =>
                            onUpdateTruth(item.id, item.true_label === 0 ? null : 0)
                          }
                        >
                          Neg
                        </button>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span
                          className={`verdict-badge ${
                            pre.predicted_label === 1 ? "pos" : "neg"
                          }`}
                          style={{ padding: "3px 9px", fontSize: "0.72rem" }}
                        >
                          {pre.predicted_class}
                        </span>
                        <span className="mono" style={{ fontSize: "0.78rem" }}>
                          {formatPercent(pre.confidence, 1)}
                        </span>
                        {item.true_label !== null && item.true_label !== undefined && (
                          pre.predicted_label === item.true_label ? (
                            <CheckCircle2 size={15} color="#34d399" />
                          ) : (
                            <XCircle size={15} color="#fb7185" />
                          )
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span
                          className={`verdict-badge ${
                            scr.predicted_label === 1 ? "pos" : "neg"
                          }`}
                          style={{ padding: "3px 9px", fontSize: "0.72rem" }}
                        >
                          {scr.predicted_class}
                        </span>
                        <span className="mono" style={{ fontSize: "0.78rem" }}>
                          {formatPercent(scr.confidence, 1)}
                        </span>
                        {item.true_label !== null && item.true_label !== undefined && (
                          scr.predicted_label === item.true_label ? (
                            <CheckCircle2 size={15} color="#34d399" />
                          ) : (
                            <XCircle size={15} color="#fb7185" />
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* PART 2: Official IMDB Test Set Benchmark Metrics (from metrics.json) */}
      {preBench && scrBench && (
        <section className="card">
          <div className="card-header">
            <div className="card-title-group">
              <div className="card-icon">
                <Award size={18} />
              </div>
              <div>
                <h2 className="card-title">
                  Official Benchmark Accuracy &amp; Evaluation Metrics
                </h2>
                <p className="card-subtitle">
                  {metrics.dataset} ({metrics.num_labels} classes:{" "}
                  {metrics.label_mapping?.["0"]} / {metrics.label_mapping?.["1"]}) — Held-out Test Set Results
                </p>
              </div>
            </div>

            {accGap !== null && (
              <span className="delta-pill tabular">
                <TrendingUp size={13} style={{ marginRight: "5px", verticalAlign: "-2px" }} />
                Pretraining Gain: +{accGap.toFixed(2)}% Accuracy
              </span>
            )}
          </div>

          <div className="benchmark-grid">
            <div className="metric-compare-list">
              <div className="metric-compare-item">
                <div className="metric-compare-head">
                  <span className="metric-compare-name">Test Accuracy</span>
                  <span className="delta-pill tabular">
                    +{accGap?.toFixed(2)} pts
                  </span>
                </div>
                <div className="bar-pair">
                  <div className="bar-row">
                    <span>Pretrained BERT</span>
                    <div className="bar-track">
                      <div
                        className="bar-fill-pretrained"
                        style={{ width: `${preBench.test_accuracy * 100}%` }}
                      />
                    </div>
                    <span className="mono" style={{ textAlign: "right", fontWeight: 700 }}>
                      {formatPercent(preBench.test_accuracy, 2)}
                    </span>
                  </div>
                  <div className="bar-row">
                    <span>Scratch BERT</span>
                    <div className="bar-track">
                      <div
                        className="bar-fill-scratch"
                        style={{ width: `${scrBench.test_accuracy * 100}%` }}
                      />
                    </div>
                    <span className="mono" style={{ textAlign: "right", fontWeight: 700 }}>
                      {formatPercent(scrBench.test_accuracy, 2)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="metric-compare-item">
                <div className="metric-compare-head">
                  <span className="metric-compare-name">Test F1 Score</span>
                  <span className="delta-pill tabular">
                    +{f1Gap?.toFixed(4)} F1
                  </span>
                </div>
                <div className="bar-pair">
                  <div className="bar-row">
                    <span>Pretrained BERT</span>
                    <div className="bar-track">
                      <div
                        className="bar-fill-pretrained"
                        style={{ width: `${preBench.test_f1 * 100}%` }}
                      />
                    </div>
                    <span className="mono" style={{ textAlign: "right", fontWeight: 700 }}>
                      {formatScore(preBench.test_f1, 4)}
                    </span>
                  </div>
                  <div className="bar-row">
                    <span>Scratch BERT</span>
                    <div className="bar-track">
                      <div
                        className="bar-fill-scratch"
                        style={{ width: `${scrBench.test_f1 * 100}%` }}
                      />
                    </div>
                    <span className="mono" style={{ textAlign: "right", fontWeight: 700 }}>
                      {formatScore(scrBench.test_f1, 4)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="metric-compare-item">
                <div className="metric-compare-head">
                  <span className="metric-compare-name">Training Time &amp; Model Scale</span>
                  <span className="delta-pill tabular">
                    {formatNumber(scrBench.parameters)} params
                  </span>
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "12px",
                    fontSize: "0.82rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  <div>
                    <div style={{ color: "var(--text-muted)", fontSize: "0.74rem" }}>
                      Pretrained Fine-Tuning Time
                    </div>
                    <div className="mono" style={{ color: "var(--text-primary)", fontWeight: 600, marginTop: "3px" }}>
                      {formatDuration(preBench.training_time_seconds)}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: "var(--text-muted)", fontSize: "0.74rem" }}>
                      From-Scratch Training Time
                    </div>
                    <div className="mono" style={{ color: "var(--text-primary)", fontWeight: 600, marginTop: "3px" }}>
                      {formatDuration(scrBench.training_time_seconds)}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="rings-stack">
              <div className="ring-card">
                <AccuracyRing
                  value={preBench.test_accuracy}
                  color="#22d3ee"
                  label="Pretrained BERT Accuracy"
                />
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.96rem" }}>
                    {preBench.display_name}
                  </div>
                  <div className="mono" style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginTop: "2px" }}>
                    {preBench.architecture}
                  </div>
                  <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "8px" }}>
                    Accuracy: <strong className="mono">{formatPercent(preBench.test_accuracy, 2)}</strong> • F1:{" "}
                    <strong className="mono">{formatScore(preBench.test_f1, 4)}</strong>
                  </div>
                </div>
              </div>

              <div className="ring-card">
                <AccuracyRing
                  value={scrBench.test_accuracy}
                  color="#f59e0b"
                  label="Scratch BERT Accuracy"
                />
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.96rem" }}>
                    {scrBench.display_name}
                  </div>
                  <div className="mono" style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginTop: "2px" }}>
                    {scrBench.architecture} • {formatNumber(scrBench.parameters)} params
                  </div>
                  <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "8px" }}>
                    Accuracy: <strong className="mono">{formatPercent(scrBench.test_accuracy, 2)}</strong> • F1:{" "}
                    <strong className="mono">{formatScore(scrBench.test_f1, 4)}</strong>
                  </div>
                </div>
              </div>

              <div className="insight-callout">
                <strong>Evaluation Takeaway:</strong> With identical 12-layer BERT
                architecture and nearly identical training duration (~19.4 min),
                leveraging pretrained <span className="mono">bert-base-uncased</span>{" "}
                weights boosts IMDB test accuracy by{" "}
                <strong>+{accGap?.toFixed(2)}%</strong> and F1 by{" "}
                <strong>+{f1Gap?.toFixed(4)}</strong> over training from random
                initialization.
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
