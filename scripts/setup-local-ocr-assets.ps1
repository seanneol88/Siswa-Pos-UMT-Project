$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$ocrDirectory = Join-Path $projectRoot "public\ocr"
$workerSource = Join-Path $projectRoot "node_modules\tesseract.js\dist\worker.min.js"
$coreSource = Join-Path $projectRoot "node_modules\tesseract.js-core\tesseract-core-lstm.wasm.js"
$coreWasmSource = Join-Path $projectRoot "node_modules\tesseract.js-core\tesseract-core-lstm.wasm"
$modelDestination = Join-Path $ocrDirectory "eng.traineddata.gz"
$modelUrl = "https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz"

foreach ($source in @($workerSource, $coreSource, $coreWasmSource)) {
  if (-not (Test-Path $source)) {
    throw "Missing $source. Run npm.cmd install tesseract.js@7.0.0 first."
  }
}

New-Item -ItemType Directory -Force -Path $ocrDirectory | Out-Null
Copy-Item $workerSource (Join-Path $ocrDirectory "worker.min.js") -Force
Copy-Item $coreSource (Join-Path $ocrDirectory "tesseract-core-lstm.wasm.js") -Force
Copy-Item $coreWasmSource (Join-Path $ocrDirectory "tesseract-core-lstm.wasm") -Force

Write-Host "Downloading the public English OCR model once for local hosting..."
curl.exe --fail --location --retry 2 --output $modelDestination $modelUrl

if ((Get-Item $modelDestination).Length -lt 1000000) {
  throw "The OCR model download is unexpectedly small; it was not accepted."
}

Write-Host "Prepared browser-only OCR assets in public\ocr. The application will serve them locally; label images are never uploaded."
