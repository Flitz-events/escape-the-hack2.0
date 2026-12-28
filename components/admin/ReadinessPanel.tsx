"use client";

import { useEffect, useRef, useState } from "react";
import { releaseMedia } from "@/lib/game/media";

type Status = "ready" | "not_ready" | "unknown";
type Result = { storage: Status; schema: Status; missing: string[]; checkedAt: Date };

function StatusPill({ status }: { status: Status }) {
  return <span className={`gcc-pill ${status === "ready" ? "ok" : status === "not_ready" ? "bad" : "wait"}`}><i />{status === "ready" ? "Gereed" : status === "not_ready" ? "Controleren" : "Niet bevestigd"}</span>;
}

export function ReadinessPanel() {
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => { active.current?.abort(); active.current = null; }, []);

  async function check() {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setResult(null);
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const storageCheck = fetch("/api/health", { cache: "no-store", signal: controller.signal })
        .then(async (response) => {
          const body = await response.json();
          const storage: Status = body.storage === "ready" ? "ready" : "not_ready";
          const schema: Status = body.schema === "ready" && response.ok ? "ready" : body.schema === "not_ready" ? "not_ready" : "unknown";
          return { storage, schema };
        })
        .catch((): { storage: Status; schema: Status } => ({ storage: "unknown", schema: "unknown" }));
      const mediaCheck = Promise.all(releaseMedia.map(async (asset) => {
        try {
          const response = await fetch(asset.path, { method: "HEAD", cache: "no-store", signal: controller.signal });
          const length = response.headers.get("content-length");
          return response.ok && response.headers.get("content-type")?.startsWith(asset.type) && (length === null || Number(length) > 0) ? null : asset.label;
        } catch { return asset.label; }
      }));
      const [health, missing] = await Promise.all([storageCheck, mediaCheck]);
      if (active.current === controller) setResult({ ...health, missing: missing.filter((label): label is string => label !== null), checkedAt: new Date() });
    } finally {
      window.clearTimeout(timeout);
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }

  return (
    <div className="gcc-pilot">
      <h2>Technische controle vóór het evenement</h2>
      <p className="gcc-note">Controleert opslag, vereiste databasekolommen en de bereikbaarheid van de film- en geluidsbestanden. Start geen sessie en verandert geen spelgegevens.</p>
      <div><button className="gcc-btn primary" type="button" disabled={busy} onClick={() => void check()}>{busy ? "Controle loopt…" : "Technische controle uitvoeren"}</button></div>
      <div aria-live="polite">
        {result && <>
          <p>Opslag <StatusPill status={result.storage} /></p>
          <p>Databaseschema <StatusPill status={result.schema} /></p>
          <p>Media: {releaseMedia.length - result.missing.length} van {releaseMedia.length} bereikbaar <StatusPill status={result.missing.length ? "not_ready" : "ready"} /></p>
          {result.missing.length > 0 && <p className="gcc-note">Niet bevestigd: {result.missing.join(", ")}.</p>}
          <p className="gcc-note">Laatst gecontroleerd: {result.checkedAt.toLocaleTimeString("nl-NL")}. Bereikbaarheid is geen bewijs dat audio op een tablet afspeelt.</p>
          <p>{result.storage === "ready" && result.schema === "ready" && !result.missing.length ? "Technische controle geslaagd. Doe ook de fysieke checklist hieronder." : "Start de pilot pas na controle van de openstaande punten."}</p>
        </>}
      </div>
    </div>
  );
}
