"use client";
import { useRef, useState } from "react";
import type { PlaySnapshot } from "@/lib/types";
import type { SupportStatus } from "@/lib/game/support";

export function SupportCall({code,status,offline,onUpdate}:{code:string;status:SupportStatus;offline:boolean;onUpdate:(snapshot:PlaySnapshot)=>void}) {
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const lock=useRef(false);
  const request = status.request;
  async function submit(action:"request"|"cancel") {
    if (offline || lock.current) return;
    lock.current=true; setBusy(true);setError("");
    try {
      const response=await fetch(`/api/play/${encodeURIComponent(code)}/support`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({task:status.task,action,id:request?.id})});
      const data=await response.json();
      if (!response.ok) { if(data?.snapshot?.ok)onUpdate(data.snapshot);setError(data?.error ?? "Geen bevestiging ontvangen. Probeer opnieuw.");return; }
      if (!data?.ok) throw new Error("Geen bevestiging");
      onUpdate(data);
    } catch {setError("Geen bevestiging ontvangen. Probeer opnieuw of spreek de instructeur aan.");}
    finally {lock.current=false;setBusy(false);}
  }
  return <section className="ia-help">
    <h3>Persoonlijke hulp</h3>
    <p role="status">{request ? request.acknowledgedAt !== null ? "De instructeur heeft jullie hulpvraag gezien." : "Jullie hulpvraag is verstuurd. De instructeur ziet deze in Game Control." : "Kom je er samen niet uit? Laat de instructeur weten dat jullie hulp nodig hebben."}</p>
    <p className="ia-free">Dit kost geen punten of hintstraf. De spelklok loopt gewoon verder als die al is gestart.</p>
    {offline && <p role="status">Geen verbinding. Spreek de instructeur rechtstreeks aan.</p>}
    {error && <p role="alert">{error}</p>}
    <button className="btn" type="button" disabled={busy||offline} onClick={()=>void submit(request?"cancel":"request")}>{busy?"Even wachten…":request?"Hulpvraag intrekken":"Vraag de instructeur om hulp"}</button>
  </section>;
}
