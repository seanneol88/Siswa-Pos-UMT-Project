"use client";

import { FormEvent, useMemo, useState } from "react";
import { CourierLabelScanner } from "@/components/courier-label-scanner";
import { LocalLabelOcr } from "@/components/local-label-ocr";
import type { ParcelStatus } from "@/generated/prisma/client";
import type { StaffParcelRecord } from "@/lib/staff-data";

const intakeStatuses = ["PROCESSING", "READY", "EXCEPTION", "UNCLAIMED"] as const;
const blankParcel = { trackingNo: "", receiverName: "", status: "PROCESSING" as (typeof intakeStatuses)[number] };
const statusLabels: Record<ParcelStatus, string> = {
  PROCESSING: "Processing",
  READY: "Ready for collection",
  COLLECTED: "Collected",
  EXCEPTION: "Needs staff follow-up",
  UNCLAIMED: "Awaiting follow-up",
};

export function ParcelWorkspace({ initialParcels }: { initialParcels: StaffParcelRecord[] }) {
  const [parcels, setParcels] = useState(initialParcels);
  const [selectedId, setSelectedId] = useState(initialParcels[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"ALL" | ParcelStatus>("ALL");
  const [showRegister, setShowRegister] = useState(false);
  const [parcelForm, setParcelForm] = useState(blankParcel);
  const [editStatus, setEditStatus] = useState<(typeof intakeStatuses)[number]>(
    initialParcels[0]?.status === "COLLECTED" ? "PROCESSING" : (initialParcels[0]?.status ?? "PROCESSING"),
  );
  const [staffNote, setStaffNote] = useState(initialParcels[0]?.staffNote ?? "");
  const [conditionNote, setConditionNote] = useState(initialParcels[0]?.conditionNote ?? "");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleScannedTracking(rawTrackingNumber: string) {
    const trackingNo = rawTrackingNumber.trim().toUpperCase().replace(/\s+/g, "");
    if (!trackingNo) {
      setNotice("The scanner did not return a tracking number. Try again or enter it manually.");
      return;
    }

    setNotice("");
    try {
      const response = await fetch(`/api/staff/parcels?trackingNo=${encodeURIComponent(trackingNo)}`);
      const body = await response.json();

      if (response.status === 404) {
        setParcelForm({ ...blankParcel, trackingNo });
        setShowRegister(true);
        setNotice(`${trackingNo} is not registered. Complete the intake form to register it.`);
        return;
      }
      if (!response.ok) {
        setNotice(body.message || "Unable to look up this tracking number.");
        return;
      }

      setQuery(trackingNo);
      await refreshParcels(body.parcel.id);
      setNotice(`Found ${body.parcel.trackingNo}: ${body.parcel.receiverName} — ${statusLabels[body.parcel.status as ParcelStatus]}.`);
    } catch {
      setNotice("The scanner could not reach the protected parcel service. Try again.");
    }
  }

  const visibleParcels = useMemo(() => parcels.filter((parcel) => {
    const term = query.trim().toLowerCase();
    const matchesSearch = !term || [parcel.trackingNo, parcel.receiverName].join(" ").toLowerCase().includes(term);
    return matchesSearch && (filter === "ALL" || parcel.status === filter);
  }), [filter, parcels, query]);
  const selected = parcels.find((parcel) => parcel.id === selectedId) ?? visibleParcels[0] ?? null;

  function selectParcel(parcel: StaffParcelRecord) {
    setSelectedId(parcel.id);
    if (parcel.status !== "COLLECTED") setEditStatus(parcel.status);
    setStaffNote(parcel.staffNote ?? "");
    setConditionNote(parcel.conditionNote ?? "");
    setNotice("");
  }

  async function refreshParcels(selectId = selectedId) {
    const response = await fetch("/api/staff/parcels");
    if (!response.ok) return;
    const next = (await response.json()).parcels as StaffParcelRecord[];
    setParcels(next);
    if (selectId && next.some((parcel) => parcel.id === selectId)) {
      selectParcel(next.find((parcel) => parcel.id === selectId)!);
    } else if (next[0]) {
      selectParcel(next[0]);
    }
  }

  async function registerParcel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setSaving(true);
    try {
      const response = await fetch("/api/staff/parcels", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(parcelForm) });
      const body = await response.json();
      if (!response.ok) { setNotice(body.message || "Unable to register the parcel."); return; }
      setParcelForm(blankParcel);
      setShowRegister(false);
      setNotice(`${body.parcel.trackingNo} is registered for ${body.parcel.receiverName}.`);
      await refreshParcels(body.parcel.id);
    } catch { setNotice("The parcel service is unavailable. Please try again."); } finally { setSaving(false); }
  }

  async function saveParcel() {
    if (!selected || selected.status === "COLLECTED") return;
    setNotice("");
    setSaving(true);
    try {
      const response = await fetch(`/api/staff/parcels/${selected.id}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ status: editStatus, staffNote, conditionNote }) });
      const body = await response.json();
      if (!response.ok) { setNotice(body.message || "Unable to save the parcel update."); return; }
      setNotice(`${body.parcel.trackingNo} has been updated.`);
      await refreshParcels(selected.id);
    } catch { setNotice("The parcel service is unavailable. Please try again."); } finally { setSaving(false); }
  }

  return <>
    <header className="ops-page-heading ops-parcels-heading"><div><p className="eyebrow"><span /> Parcel management</p><h1>Keep every record<br /><em>moving clearly.</em></h1></div><button className="ops-primary-button" onClick={() => { setShowRegister((value) => !value); setNotice(""); }}>{showRegister ? "Close intake form" : <><span>＋</span> Register parcel</>}</button></header>

    {showRegister && <section className="ops-register-card"><div className="register-card-copy"><p className="eyebrow"><span /> New arrival</p><h2>Register a parcel.</h2><p>Only a tracking number, receiver name, and operational status are required. Do not enter matric numbers, email addresses, phone numbers, or ID details.</p><div><span>1</span> Tracking number <span>2</span> Receiver name <span>3</span> Operational status</div></div><form onSubmit={registerParcel} className="ops-register-form">
      <label>Tracking number<input value={parcelForm.trackingNo} onChange={(event) => setParcelForm({ ...parcelForm, trackingNo: event.target.value })} placeholder="Courier tracking number" autoCapitalize="characters" autoComplete="off" required /></label>
      <label>Receiver name<input value={parcelForm.receiverName} onChange={(event) => setParcelForm({ ...parcelForm, receiverName: event.target.value })} placeholder="Receiver name shown on the parcel" autoComplete="off" required /></label>
      <LocalLabelOcr disabled={saving} onCandidate={(receiverName) => setParcelForm((current) => ({ ...current, receiverName }))} />
      <label>Operational status<select value={parcelForm.status} onChange={(event) => setParcelForm({ ...parcelForm, status: event.target.value as (typeof intakeStatuses)[number] })}>{intakeStatuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></label>
      <button className="ops-primary-button" disabled={saving} type="submit">{saving ? "Saving…" : "Save parcel record →"}</button>
    </form></section>}

    <CourierLabelScanner disabled={saving} onDetected={(trackingNo) => void handleScannedTracking(trackingNo)} />

    <section className="ops-parcel-tools"><label className="ops-search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tracking number or receiver name" /></label><div className="ops-filter-group">{(["ALL", "PROCESSING", "READY", "EXCEPTION", "COLLECTED"] as const).map((value) => <button key={value} className={filter === value ? "active" : ""} onClick={() => setFilter(value)}>{value === "ALL" ? "All" : statusLabels[value]}</button>)}</div></section>

    {notice && <p className={notice.includes("Unable") || notice.includes("unable") || notice.includes("unavailable") ? "ops-notice error" : "ops-notice"}>{notice}</p>}

    <section className="ops-parcel-layout">
      <article className="ops-parcel-list-card"><div className="ops-list-head"><div><h2>Parcel records</h2><p>{visibleParcels.length} shown · 100 latest max</p></div><button onClick={() => void refreshParcels()}>Refresh ↻</button></div><div className="ops-parcel-list">{visibleParcels.map((parcel) => <button className={`ops-parcel-row ${selected?.id === parcel.id ? "selected" : ""}`} key={parcel.id} onClick={() => selectParcel(parcel)}><span className="parcel-row-mark">□</span><span className="parcel-row-main"><strong>{parcel.trackingNo}</strong><small>{parcel.receiverName}</small></span><span><i className={`ops-status ${parcel.status.toLowerCase()}`}>{statusLabels[parcel.status]}</i></span></button>)}{visibleParcels.length === 0 && <p className="ops-empty-inline">No parcel records match this view.</p>}</div></article>
      <aside className="ops-parcel-detail">{selected ? <><div className="detail-topline"><span>Record detail</span><i className={`ops-status ${selected.status.toLowerCase()}`}>{statusLabels[selected.status]}</i></div><h2>{selected.trackingNo}</h2><p className="detail-recipient">{selected.receiverName}</p><div className="detail-meta"><div><span>Received</span><strong>{new Intl.DateTimeFormat("en-MY", { dateStyle: "medium", timeStyle: "short" }).format(new Date(selected.receivedAt))}</strong></div><div><span>Registered by</span><strong>{selected.registeredBy}</strong></div><div><span>Collection</span><strong>{selected.collection ? `Recorded by ${selected.collection.collectedBy}` : "Not collected"}</strong></div></div>
        {selected.status === "COLLECTED" ? <p className="ops-notice">This parcel is locked because collection has been recorded.</p> : <div className="detail-editor"><label>Status<select value={editStatus} onChange={(event) => setEditStatus(event.target.value as (typeof intakeStatuses)[number])}>{intakeStatuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></label><label>Staff note <small>Do not enter ID or contact details</small><textarea value={staffNote} onChange={(event) => setStaffNote(event.target.value)} placeholder="Add a short internal handover note" maxLength={500} /></label><label>Condition / exception note<textarea value={conditionNote} onChange={(event) => setConditionNote(event.target.value)} placeholder="Record condition or exception details" maxLength={500} /></label><button className="ops-secondary-button" disabled={saving} onClick={() => void saveParcel()}>{saving ? "Saving…" : "Save record update"}</button></div>}
      </> : <div className="ops-detail-empty"><span>□</span><h2>Select a parcel</h2><p>Choose a record from the list to update its status or notes.</p></div>}</aside>
    </section>
  </>;
}
