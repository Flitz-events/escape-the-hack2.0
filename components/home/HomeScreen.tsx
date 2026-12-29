"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DEMO_CODE } from "@/lib/game/demo";
import { normalizeTeamCode, validTeamCode } from "@/lib/game/player-ui";
import { clearDemoClient, DemoJumps } from "./DemoJumps";
import { Pwa } from "../Pwa";
import "./home.css";

export function HomeScreen() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const joining = useRef(false);

  async function join(event: React.FormEvent) {
    event.preventDefault();
    if (joining.current) return;
    const next = normalizeTeamCode(code);
    if (!validTeamCode(next)) {
      setError("Controleer de teamcode. Je krijgt deze van de instructeur.");
      return;
    }
    joining.current = true;
    setBusy(true);
    setError("");
    try {
      const opening = next === DEMO_CODE;
      const response = await fetch(`/api/play/${encodeURIComponent(next)}${opening ? "?start=1" : ""}`, { cache: "no-store" });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(response.status >= 500 ? "De spelserver is niet bereikbaar. Vraag de instructeur om hulp." : typeof data?.error === "string" ? data.error : "Deze code hoort bij geen enkel team.");
        return;
      }
      if (opening) clearDemoClient(next);
      router.push(`/play/${next}`);
    } catch {
      setError("Geen verbinding met de spelserver. Controleer het wifi-netwerk en probeer opnieuw.");
    } finally {
      joining.current = false;
      setBusy(false);
    }
  }

  return (
    <main className="eth-home">
      <Pwa />
      <header className="eth-home-header">
        <div className="eth-home-brand"><img src="/icon.svg" width={44} height={44} alt="" /><span>Flitz-events</span></div>
        <span className="eth-home-format">Interactieve cybersecurity-ervaring</span>
      </header>
      <div className="eth-home-main">
        <section className="eth-home-intro">
          <h1>ESCAPE<br />THE HACK<span>2.0 — THE BREACH</span></h1>
          <p>Jullie zijn ingehuurd door Nexora Technologies. Er is een signaal dat informatie buiten het bedrijf ligt. Zoek samen uit wat er is gebeurd.</p>
          <div className="eth-home-story"><span>Jullie rol</span><strong>Cybersecurityteam</strong></div>
        </section>
        <div className="eth-home-access">
          <form className="eth-home-card" onSubmit={join}>
            <h2>Deelnemen aan het spel</h2>
            <p>Voer de teamcode in die je van de instructeur hebt gekregen, of scan de QR-code van jouw team.</p>
            <label htmlFor="code">Teamcode</label>
            <input id="code" data-testid="join-code" autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck={false} maxLength={24} value={code} onChange={(event) => { setCode(normalizeTeamCode(event.target.value)); setError(""); }} placeholder="Vul je code in" aria-invalid={Boolean(error)} aria-describedby={error ? "join-error" : undefined} disabled={busy} />
            {error && <p className="eth-home-error" role="alert" id="join-error">{error}</p>}
            <button className="btn btn-primary" data-testid="join-submit" type="submit" disabled={busy}>{busy ? "Verbinding maken…" : "Naar de teamlobby"}</button>
            <small>De spelklok begint nog niet.</small>
          </form>
          <section className="eth-home-staff" aria-label="Voor instructeurs">
            <h2>Voor instructeurs</h2>
            <a href="/admin"><span><strong>Game Control</strong><small>Sessies, teams en live spelbeheer</small></span><span aria-hidden="true">→</span></a>
            <a href="/admin/documenten" data-testid="documents-entry"><span><strong>Documentencentrum</strong><small>Spelboek, antwoorden en handleidingen</small></span><span aria-hidden="true">→</span></a>
            <small>Beide onderdelen vereisen instructeurstoegang.</small>
          </section>
          <DemoJumps />
        </div>
      </div>
    </main>
  );
}
