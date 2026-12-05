"use client";

import { BrowserMultiFormatReader } from "@zxing/browser";
import { FormEvent, useEffect, useRef, useState } from "react";

type CourierLabelScannerProps = {
  disabled?: boolean;
  onDetected: (rawTrackingNumber: string) => void;
};

export function CourierLabelScanner({
  disabled = false,
  onDetected,
}: CourierLabelScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<{ stop: () => void } | null>(null);
  const handledRef = useRef(false);

  const [isScanning, setIsScanning] = useState(false);
  const [manualValue, setManualValue] = useState("");
  const [message, setMessage] = useState(
    "Use the camera or enter the tracking number manually.",
  );

  function stopScanner() {
    try {
      controlsRef.current?.stop();
    } catch {
      // Camera may already have been released by the browser.
    }

    controlsRef.current = null;
    setIsScanning(false);
  }

  function handleTrackingNumber(value: string) {
    const trackingNumber = value.trim();

    if (!trackingNumber) {
      setMessage("Enter a tracking number before searching.");
      return;
    }

    handledRef.current = true;
    stopScanner();
    setManualValue(trackingNumber);
    setMessage("Tracking number captured. Looking up the staff record…");
    onDetected(trackingNumber);
  }

  async function startScanner() {
    if (disabled) return;

    if (!navigator.mediaDevices?.getUserMedia) {
      setMessage(
        "Camera scanning is unavailable in this browser. Enter the tracking number manually.",
      );
      return;
    }

    if (!videoRef.current) {
      setMessage("The scanner preview is not ready. Please try again.");
      return;
    }

    handledRef.current = false;
    setMessage("Requesting camera access…");
    setIsScanning(true);

    try {
      const reader = new BrowserMultiFormatReader();

      const controls = await reader.decodeFromConstraints(
        {
          audio: false,
          video: { facingMode: { ideal: "environment" } },
        },
        videoRef.current,
        (result) => {
          if (result && !handledRef.current) {
            handleTrackingNumber(result.getText());
          }
        },
      );

      controlsRef.current = controls;
      setMessage("Point the camera at the courier QR code or barcode.");
    } catch (error) {
      stopScanner();

      const details =
        error instanceof Error ? error.message : "Unknown camera error";

      setMessage(
        `Unable to open the camera. Enter the tracking number manually. (${details})`,
      );
    }
  }

  function submitManualEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    handleTrackingNumber(manualValue);
  }

  useEffect(() => {
    return () => {
      try {
        controlsRef.current?.stop();
      } catch {
        // Nothing else is required during component cleanup.
      }
    };
  }, []);

  return (
    <section className="courier-scan-card" aria-labelledby="courier-scan-title">
      <div className="courier-scan-copy">
        <p className="eyebrow">
          <span /> Courier label scanner
        </p>

        <h2 id="courier-scan-title">Scan an existing parcel label.</h2>

        <p>
          Staff-only lookup. The camera reads the courier QR code or barcode,
          then Siswa Pos searches by its exact tracking number.
        </p>
      </div>

      <div className="courier-scan-preview">
        <video
          ref={videoRef}
          className={isScanning ? "is-active" : ""}
          muted
          playsInline
          aria-label="Courier label scanner preview"
        />

        {!isScanning && (
          <div className="courier-scan-placeholder" aria-hidden="true">
            <span>⌁</span>
            <p>Camera preview is off</p>
          </div>
        )}
      </div>

      <div className="courier-scan-actions">
        <button
          className="ops-primary-button"
          type="button"
          disabled={disabled || isScanning}
          onClick={() => void startScanner()}
        >
          {isScanning ? "Scanning…" : "Open camera scanner"}
        </button>

        {isScanning && (
          <button
            className="ops-secondary-button"
            type="button"
            onClick={stopScanner}
          >
            Stop camera
          </button>
        )}
      </div>

      <form className="courier-manual-form" onSubmit={submitManualEntry}>
        <label htmlFor="manual-tracking">
          Or enter tracking number manually
        </label>

        <div>
          <input
            id="manual-tracking"
            value={manualValue}
            onChange={(event) => setManualValue(event.target.value)}
            placeholder="Scan result or courier tracking number"
            autoCapitalize="characters"
            autoComplete="off"
            maxLength={80}
            disabled={disabled}
          />

          <button
            type="submit"
            className="ops-secondary-button"
            disabled={disabled}
          >
            Find parcel
          </button>
        </div>
      </form>

      <p className="courier-scan-message" aria-live="polite">
        {message}
      </p>
    </section>
  );
}