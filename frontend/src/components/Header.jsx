import React from "react";
import { BrainCircuit, Database, Cpu } from "lucide-react";

export default function Header({ health, datasetName }) {
  const isOnline = health?.status === "ok";

  return (
    <header className="top-header">
      <div className="container header-inner">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <BrainCircuit size={22} />
          </div>
          <div>
            <h1 className="brand-title">BERT Sentiment Evaluation Studio</h1>
            <p className="brand-subtitle">
              Pretrained vs. From-Scratch Transformer Comparison
            </p>
          </div>
        </div>

        <div className="header-badges">
          <div className="pill-badge">
            <Database size={14} />
            <span>{datasetName || "IMDB Sentiment Classification"}</span>
          </div>

          {health?.device && (
            <div className="pill-badge">
              <Cpu size={14} />
              <span className="mono">{health.device.toUpperCase()}</span>
            </div>
          )}

          <div className={`pill-badge ${isOnline ? "online" : "offline"}`}>
            <span className="status-dot" />
            <span>
              {isOnline ? "2 Models Ready" : "Connecting to API..."}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
