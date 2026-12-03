"use client";

import { FormEvent, useState } from "react";
import { CourierLabelScanner } from "@/components/courier-label-scanner";

type VerificationResult = { trackingNo: string; receiverName: string; status: "COLLECTED"; collectedAt: string };

export function CollectionWorkspace() {
  const [trackingNo, setTrackingNo] = useState("");
  const [attested, setAttested] = useState(false);
  const [note, setNote] = useState("");
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [message, setMessage] = useState("");
  const [verifying, setVerifying] = useState(false);

  function handleTrackingNumber(rawTrackingNumber: string) {
    setTrackingNo(rawTrackingNumber.trim().toUpperCase().replace(/\s+/g, ""));
    setMessage("Tracking number captured. Complete the in-person recipient check before recording collection.");
  }

  async function verifyCollection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setResult(null);
    setVerifying(true);
    try {
      const response = await fetch("/api/staff/collections/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ trackingNo, attested, note }) });
      const body = await response.json();
      if (!response.ok) { setMessage(body.message || "The collection could not be recorded."); return; }
      setResult(body.parcel);
      setTrackingNo("");
      setAttested(false);
      setNote("");
    } catch { setMessage("The collection service is unavailable. Please try again."); } finally { setVerifying(false); }
  }

  return <>
    <header className="ops-page-heading"><div><p className="eyebrow"><span /> Collection desk</p><h1>Verify in person.<br /><em>Close the loop.</em></h1></div><div className="ops-heading-status"><span><i /> Staff-attributed verification</span><p>One parcel, one collection record</p></div></header>
    <section className="ops-collection-layout">
      <article className="ops-scan-card"><div className="scan-illustration" aria-hidden="true"><div className="scan-corners"><i /><i /><i /><i /></div><div className="scan-qr"><span /><span /><span /><span /><span /><span /><span /><span /><span /></div><p>Ready to verify</p></div><p className="eyebrow"><span /> Collection process</p><h2>Check the recipient.<br />Keep no ID data.</h2><p>Use the original courier label to locate the parcel. Visually compare the receiver name with the recipient’s physical ID, but never type, scan, photograph, or store the ID number.</p><div className="scan-rules"><span><i>1</i> Parcel must be Ready</span><span><i>2</i> Check the receiver in person</span><span><i>3</i> Record staff attestation</span></div></article>
      <article className="ops-verify-card"><div className="verify-card-heading"><span className="verify-icon">⌁</span><div><p className="eyebrow"><span /> Record collection</p><h2>Collection check</h2></div></div><p className="verify-lede">Scan the existing courier QR code or barcode, or enter its tracking number manually.</p><CourierLabelScanner disabled={verifying} onDetected={handleTrackingNumber} /><form onSubmit={verifyCollection}><label>Tracking number<input value={trackingNo} onChange={(event) => setTrackingNo(event.target.value)} placeholder="Courier tracking number" autoCapitalize="characters" autoComplete="off" required minLength={4} maxLength={80} /></label><label className="collection-attestation"><input type="checkbox" checked={attested} onChange={(event) => setAttested(event.target.checked)} required /><span>I checked the recipient in person and will not record any identity document, matric number, contact detail, or image.</span></label><label>Handover note <small>optional; no personal identifiers</small><textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} placeholder="Optional operational note" /></label><button className="ops-primary-button" disabled={verifying || !attested} type="submit">{verifying ? "Recording collection…" : "Record collection →"}</button></form>{message && <p className="ops-notice error">{message}</p>}{result && <div className="verification-success"><span>✓</span><div><p>Collection recorded</p><h3>{result.trackingNo}</h3><strong>{result.receiverName} · Collected</strong><small>{new Intl.DateTimeFormat("en-MY", { dateStyle: "full", timeStyle: "short" }).format(new Date(result.collectedAt))}</small></div></div>}<div className="verify-note"><span>✦</span><p><strong>Audit event created</strong>The record identifies the responsible staff account and collection time, not the recipient’s ID.</p></div></article>
    </section>
  </>;
}
