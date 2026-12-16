import React from "react";
import {
  CheckCircle2,
  XCircle,
  Scale,
  Clock,
  Hash,
  ThumbsUp,
  ThumbsDown,
  AlertTriangle,
} from "lucide-react";
import { formatPercent } from "../utils/metrics.js";

function ModelPredictionCard({ title, architecture, prediction }) {
  if (!prediction) return null;
  const isPositive = prediction.predicted_label === 1;
  const posProb = prediction.probabilities?.Positive ?? 0;
  const negProb = prediction.probabilities?.Negative ?? 0;

  return (
    <div className={`model-card ${isPositive ? "positive" : "negative"}`}>
      <div className="model-card-top">
        <div>
          <h3 className="model-name">{title}</h3>
          <p className="model-arch mono">{architecture}</p>
        </div>

        <span className={`verdict-badge ${isPositive ? "pos" : "neg"}`}>
          {isPositive ? <ThumbsUp size={13} /> : <ThumbsDown size={13} />}
          {prediction.predicted_class}
        </span>
      </div>

      <div className="confidence-hero">
        <div>
          <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: "2px" }}>
            Prediction Confidence
          </div>
          <div className="confidence-big tabular">
            {formatPercent(prediction.confidence, 2)}
          </div>
        </div>

        {prediction.is_correct !== null && prediction.is_correct !== undefined && (
          <span
            className={`correctness-tag ${
              prediction.is_correct ? "correct" : "incorrect"
            }`}
          >
            {prediction.is_correct ? (
              <>
                <CheckCircle2 size={14} /> Matches Ground Truth
              </>
            ) : (
              <>
                <XCircle size={14} /> Missed Ground Truth
              </>
            )}
          </span>
        )}
      </div>

      <div className="prob-bars">
        <div className="prob-row">
          <div className="prob-label-row">
            <span>Positive (Label 1)</span>
            <span className="mono">{formatPercent(posProb, 2)}</span>
          </div>
          <div className="prob-track">
            <div
              className="prob-fill pos"
              style={{ width: `${Math.max(posProb * 100, 1.5)}%` }}
            />
          </div>
        </div>

        <div className="prob-row">
          <div className="prob-label-row">
            <span>Negative (Label 0)</span>
            <span className="mono">{formatPercent(negProb, 2)}</span>
          </div>
          <div className="prob-track">
            <div
              className="prob-fill neg"
              style={{ width: `${Math.max(negProb * 100, 1.5)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="model-meta-footer">
        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <Hash size={13} />
          <span className="mono">{prediction.token_count}</span> / 512 tokens
          {prediction.truncated ? " (truncated)" : ""}
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <Clock size={13} />
          <span className="mono">{prediction.latency_ms} ms</span>
        </span>
      </div>
    </div>
  );
}

export default function PredictionComparison({ latestResult, metrics }) {
  if (!latestResult) return null;

  const pretrainedMeta = metrics?.models?.pretrained_bert;
  const scratchMeta = metrics?.models?.scratch_bert;

  const agreed = latestResult.agreement;
  const hasGroundTruth =
    latestResult.true_label !== null && latestResult.true_label !== undefined;

  return (
    <section className="card animate-enter">
      <div className="card-header">
        <div className="card-title-group">
          <div className="card-icon">
            <Scale size={18} />
          </div>
          <div>
            <h2 className="card-title">Live Model Inference Results</h2>
            <p className="card-subtitle">
              Latest input evaluated simultaneously across both BERT models
            </p>
          </div>
        </div>

        {hasGroundTruth && (
          <span
            className={`verdict-badge ${
              latestResult.true_label === 1 ? "pos" : "neg"
            }`}
          >
            Ground Truth: {latestResult.true_class}
          </span>
        )}
      </div>

      <div
        style={{
          padding: "12px 16px",
          borderRadius: "12px",
          background: "rgba(7, 10, 18, 0.58)",
          border: "1px solid var(--border-subtle)",
          marginBottom: "16px",
          fontSize: "0.88rem",
          color: "var(--text-secondary)",
          lineHeight: 1.55,
        }}
      >
        <strong style={{ color: "var(--text-primary)" }}>Evaluated Input: </strong>
        “{latestResult.text}”
      </div>

      <div className={`agreement-banner ${agreed ? "agree" : "disagree"}`}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {agreed ? (
            <CheckCircle2 size={18} color="#34d399" />
          ) : (
            <AlertTriangle size={18} color="#fbbf24" />
          )}
          <div>
            <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>
              {agreed
                ? `Consensus: Both models predicted ${latestResult.predictions.pretrained_bert.predicted_class}`
                : "Model Disagreement Detected"}
            </div>
            <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
              {agreed
                ? "Pretrained + Fine-Tuned BERT and BERT from Scratch agree on the sentiment polarity."
                : `Pretrained BERT predicted ${latestResult.predictions.pretrained_bert.predicted_class}, while Scratch BERT predicted ${latestResult.predictions.scratch_bert.predicted_class}.`}
            </div>
          </div>
        </div>
      </div>

      <div className="models-grid">
        <ModelPredictionCard
          title={pretrainedMeta?.display_name || "Pretrained + Fine-Tuned BERT"}
          architecture={pretrainedMeta?.architecture || "bert-base-uncased"}
          prediction={latestResult.predictions?.pretrained_bert}
        />
        <ModelPredictionCard
          title={scratchMeta?.display_name || "BERT from Scratch"}
          architecture={scratchMeta?.architecture || "BertConfig (from scratch)"}
          prediction={latestResult.predictions?.scratch_bert}
        />
      </div>
    </section>
  );
}
