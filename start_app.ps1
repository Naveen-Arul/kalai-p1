# Launch BERT Sentiment Evaluation Studio (FastAPI + Built React UI)
$ErrorActionPreference = "Stop"

$PythonExe = "C:\Users\navee\AppData\Local\Programs\Python\Python311\python.exe"
if (-not (Test-Path $PythonExe)) {
    $PythonExe = "python"
}

Write-Host "Starting BERT Sentiment Evaluation Studio on http://127.0.0.1:8000 ..." -ForegroundColor Cyan
& $PythonExe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
