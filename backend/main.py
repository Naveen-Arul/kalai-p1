from contextlib import asynccontextmanager
import gc
import json
import os
from pathlib import Path
import shutil
import tempfile
import time
from typing import Any, Optional

os.environ.setdefault("HF_HOME", str(Path(tempfile.gettempdir()) / "hf_home"))
os.environ.setdefault("HF_HUB_DISABLE_XET", "1")
os.environ.setdefault("HF_HUB_ENABLE_HF_TRANSFER", "0")

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
import torch
from transformers import AutoModelForSequenceClassification, AutoTokenizer

BASE_DIR = Path(__file__).resolve().parent.parent
METRICS_PATH = BASE_DIR / "metrics.json"
FRONTEND_DIST_DIR = BASE_DIR / "frontend" / "dist"

MODEL_DIRS = {
    "pretrained_bert": BASE_DIR / "pretrained_bert",
    "scratch_bert": BASE_DIR / "scratch_bert",
}

LOADED_MODELS: dict[str, dict[str, Any]] = {}


class PredictRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=20000)
    true_label: Optional[int] = Field(default=None, ge=0, le=1)


class BatchItem(BaseModel):
    text: str = Field(..., min_length=1, max_length=20000)
    true_label: Optional[int] = Field(default=None, ge=0, le=1)


class BatchEvaluateRequest(BaseModel):
    items: list[BatchItem] = Field(..., min_length=1, max_length=50)


def load_metrics_data() -> dict[str, Any]:
    if not METRICS_PATH.exists():
        raise FileNotFoundError(f"metrics.json not found at {METRICS_PATH}")
    with METRICS_PATH.open("r", encoding="utf-8") as f:
        return json.load(f)


def load_all_models() -> None:
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    hf_repo = os.getenv("HF_MODEL_REPO", "").strip()
    hf_token = os.getenv("HF_TOKEN", "").strip() or None

    for model_key, model_path in MODEL_DIRS.items():
        local_weights = model_path / "model.safetensors"
        if local_weights.exists():
            tokenizer = AutoTokenizer.from_pretrained(str(model_path))
            model = AutoModelForSequenceClassification.from_pretrained(str(model_path))
        elif hf_repo:
            tmp_cache = Path(tempfile.mkdtemp(prefix=f"hf_{model_key}_"))
            try:
                tokenizer = AutoTokenizer.from_pretrained(
                    hf_repo,
                    subfolder=model_key,
                    cache_dir=str(tmp_cache),
                    token=hf_token,
                )
                model = AutoModelForSequenceClassification.from_pretrained(
                    hf_repo,
                    subfolder=model_key,
                    cache_dir=str(tmp_cache),
                    token=hf_token,
                )
            finally:
                shutil.rmtree(tmp_cache, ignore_errors=True)
                gc.collect()
        else:
            raise FileNotFoundError(
                f"Model weights not found at {local_weights} and HF_MODEL_REPO is not set."
            )

        model.to(device)
        model.eval()
        param_count = sum(p.numel() for p in model.parameters())
        LOADED_MODELS[model_key] = {
            "tokenizer": tokenizer,
            "model": model,
            "device": device,
            "parameters": param_count,
            "config": {
                "max_position_embeddings": getattr(model.config, "max_position_embeddings", 512),
                "hidden_size": getattr(model.config, "hidden_size", 768),
                "num_hidden_layers": getattr(model.config, "num_hidden_layers", 12),
                "num_attention_heads": getattr(model.config, "num_attention_heads", 12),
                "vocab_size": getattr(model.config, "vocab_size", 30522),
            },
        }
        gc.collect()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    load_all_models()
    yield
    LOADED_MODELS.clear()


app = FastAPI(
    title="BERT Sentiment Evaluation Studio API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def run_single_model_inference(
    model_key: str,
    text: str,
    label_mapping: dict[str, str],
    true_label: Optional[int] = None,
) -> dict[str, Any]:
    bundle = LOADED_MODELS.get(model_key)
    if bundle is None:
        raise HTTPException(status_code=503, detail=f"Model '{model_key}' is not loaded.")

    tokenizer = bundle["tokenizer"]
    model = bundle["model"]
    device = bundle["device"]
    max_len = bundle["config"]["max_position_embeddings"]

    start_time = time.perf_counter()
    raw_token_ids = tokenizer.encode(text, add_special_tokens=True, truncation=False)
    total_tokens = len(raw_token_ids)
    truncated = total_tokens > max_len

    encoded = tokenizer(
        text,
        return_tensors="pt",
        truncation=True,
        max_length=max_len,
        padding=False,
    )
    encoded = {k: v.to(device) for k, v in encoded.items()}

    with torch.no_grad():
        outputs = model(**encoded)
        logits = outputs.logits
        probs = torch.softmax(logits, dim=-1)[0].detach().cpu().tolist()

    latency_ms = round((time.perf_counter() - start_time) * 1000, 2)

    neg_prob = float(probs[0])
    pos_prob = float(probs[1])
    pred_label = 1 if pos_prob >= neg_prob else 0
    pred_name = label_mapping.get(str(pred_label), "Positive" if pred_label == 1 else "Negative")
    confidence = max(neg_prob, pos_prob)

    return {
        "model_key": model_key,
        "predicted_label": pred_label,
        "predicted_class": pred_name,
        "confidence": round(confidence, 6),
        "probabilities": {
            "Negative": round(neg_prob, 6),
            "Positive": round(pos_prob, 6),
        },
        "latency_ms": latency_ms,
        "token_count": min(total_tokens, max_len),
        "raw_token_count": total_tokens,
        "truncated": truncated,
        "is_correct": None if true_label is None else (pred_label == true_label),
    }


def compute_classification_metrics(
    predictions: list[int],
    truths: list[int],
) -> dict[str, Any]:
    total = len(truths)
    if total == 0:
        return {
            "count": 0,
            "accuracy": None,
            "precision": None,
            "recall": None,
            "f1": None,
            "confusion_matrix": {"tp": 0, "tn": 0, "fp": 0, "fn": 0},
        }

    tp = sum(1 for p, t in zip(predictions, truths) if p == 1 and t == 1)
    tn = sum(1 for p, t in zip(predictions, truths) if p == 0 and t == 0)
    fp = sum(1 for p, t in zip(predictions, truths) if p == 1 and t == 0)
    fn = sum(1 for p, t in zip(predictions, truths) if p == 0 and t == 1)

    accuracy = (tp + tn) / total
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) > 0 else 0.0

    return {
        "count": total,
        "accuracy": round(accuracy, 6),
        "precision": round(precision, 6),
        "recall": round(recall, 6),
        "f1": round(f1, 6),
        "confusion_matrix": {"tp": tp, "tn": tn, "fp": fp, "fn": fn},
    }


@app.get("/api/health")
def health_check() -> dict[str, Any]:
    return {
        "status": "ok",
        "models_loaded": list(LOADED_MODELS.keys()),
        "device": str(next(iter(LOADED_MODELS.values()))["device"]) if LOADED_MODELS else "none",
        "torch_version": torch.__version__,
    }


@app.get("/api/metrics")
def get_metrics() -> dict[str, Any]:
    data = load_metrics_data()
    models_section = data.get("models", {})
    for model_key, bundle in LOADED_MODELS.items():
        if model_key in models_section:
            models_section[model_key].setdefault("parameters", bundle["parameters"])
            models_section[model_key]["architecture_details"] = bundle["config"]
    return data


@app.post("/api/predict")
def predict_sentiment(request: PredictRequest) -> dict[str, Any]:
    text = request.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Input text cannot be empty.")

    metrics = load_metrics_data()
    label_mapping = metrics.get("label_mapping", {"0": "Negative", "1": "Positive"})

    pretrained_res = run_single_model_inference(
        "pretrained_bert", text, label_mapping, request.true_label
    )
    scratch_res = run_single_model_inference(
        "scratch_bert", text, label_mapping, request.true_label
    )

    return {
        "text": text,
        "true_label": request.true_label,
        "true_class": (
            label_mapping.get(str(request.true_label)) if request.true_label is not None else None
        ),
        "agreement": pretrained_res["predicted_label"] == scratch_res["predicted_label"],
        "predictions": {
            "pretrained_bert": pretrained_res,
            "scratch_bert": scratch_res,
        },
        "benchmark_metrics": metrics,
    }


@app.post("/api/evaluate-batch")
def evaluate_batch(request: BatchEvaluateRequest) -> dict[str, Any]:
    metrics = load_metrics_data()
    label_mapping = metrics.get("label_mapping", {"0": "Negative", "1": "Positive"})

    results = []
    pre_preds, scr_preds, truths = [], [], []
    agreements = 0

    for item in request.items:
        text = item.text.strip()
        if not text:
            continue
        pre_res = run_single_model_inference("pretrained_bert", text, label_mapping, item.true_label)
        scr_res = run_single_model_inference("scratch_bert", text, label_mapping, item.true_label)
        agreed = pre_res["predicted_label"] == scr_res["predicted_label"]
        if agreed:
            agreements += 1
        if item.true_label is not None:
            pre_preds.append(pre_res["predicted_label"])
            scr_preds.append(scr_res["predicted_label"])
            truths.append(item.true_label)

        results.append(
            {
                "text": text,
                "true_label": item.true_label,
                "true_class": (
                    label_mapping.get(str(item.true_label)) if item.true_label is not None else None
                ),
                "agreement": agreed,
                "predictions": {
                    "pretrained_bert": pre_res,
                    "scratch_bert": scr_res,
                },
            }
        )

    if not results:
        raise HTTPException(status_code=400, detail="No valid non-empty inputs provided.")

    return {
        "total_items": len(results),
        "labeled_items": len(truths),
        "agreement_rate": round(agreements / len(results), 6),
        "evaluation": {
            "pretrained_bert": compute_classification_metrics(pre_preds, truths),
            "scratch_bert": compute_classification_metrics(scr_preds, truths),
        },
        "results": results,
        "benchmark_metrics": metrics,
    }


if FRONTEND_DIST_DIR.exists():
    assets_dir = FRONTEND_DIST_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_frontend(full_path: str):
        candidate = FRONTEND_DIST_DIR / full_path
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(FRONTEND_DIST_DIR / "index.html"))
