"use client";

import { ChangeEvent, useRef, useState } from "react";
import type { Worker } from "tesseract.js";

type LocalLabelOcrProps = {
  disabled?: boolean;
  onCandidate: (receiverName: string) => void;
};

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

function candidateNameFromText(text: string) {
  const candidates = text
    .split(/\r?\n/)
    .map((line) => line
      .replace(/[^\p{L}\p{M}\s.'’\-]/gu, " ")
      .replace(/\s+/g, " ")
      .trim())
    .filter((line) => line.length >= 2 && line.length <= 120)
    .filter((line) => /\p{L}/u.test(line))
    .filter((line) => !/^(to|name|recipient|receiver|address|phone|postcode|poskod|tel|ref)$/i.test(line));

  return candidates[0] ?? "";
}

export function LocalLabelOcr({ disabled = false, onCandidate }: LocalLabelOcrProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Optional: capture only the printed receiver-name area of the label for on-device OCR.");

  async function readLabel(event: ChangeEvent<HTMLInputElement>) {
    const image = event.target.files?.[0];
    event.target.value = "";

    if (!image || disabled || busy) return;
    if (!image.type.startsWith("image/")) {
      setMessage("Choose a photo file. No image is uploaded or stored.");
      return;
    }
    if (image.size > MAX_IMAGE_BYTES) {
      setMessage("Use an image smaller than 8 MB. Frame only the receiver-name area when taking the photo.");
      return;
    }

    setBusy(true);
    setMessage("Reading the selected name area locally on this device…");
    let worker: Worker | null = null;

    try {
      const { createWorker } = await import("tesseract.js");
      const activeWorker = await createWorker("eng", 1, {
        workerPath: "/ocr/worker.min.js",
        corePath: "/ocr/tesseract-core-lstm.wasm.js",
        langPath: "/ocr",
        logger: (progress) => {
          if (progress.status === "recognizing text" && progress.progress > 0.1) {
            setMessage("Reading the selected name area locally on this device…");
          }
        },
      });
      worker = activeWorker;

      const result = await activeWorker.recognize(image);
      const candidate = candidateNameFromText(result.data.text);
      if (!candidate) {
        setMessage("No usable Latin-script name was detected. Retake a close photo of only the printed name, or enter it manually.");
        return;
      }

      onCandidate(candidate);
      setMessage("A name suggestion was added. Check and correct it before saving; the image and raw OCR text were not saved.");
    } catch {
      setMessage("The local OCR helper could not read that image. Enter the receiver name manually instead.");
    } finally {
      if (worker) await worker.terminate().catch(() => undefined);
      setBusy(false);
    }
  }

  return <section className="local-ocr-card" aria-labelledby="local-ocr-title">
    <div><p className="eyebrow"><span /> Optional browser-only OCR</p><h3 id="local-ocr-title">Read the receiver name from a close label photo.</h3><p>Frame only the printed receiver-name area. The photo and raw OCR text stay on this device and are discarded after a suggestion is made.</p></div>
    <input ref={inputRef} type="file" accept="image/*" capture="environment" onChange={(event) => void readLabel(event)} hidden />
    <button className="ops-secondary-button" type="button" disabled={disabled || busy} onClick={() => inputRef.current?.click()}>{busy ? "Reading locally…" : "Capture name area"}</button>
    <p className="local-ocr-message" aria-live="polite">{message}</p>
  </section>;
}
