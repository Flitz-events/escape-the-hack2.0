"use client";
import { useEffect, useRef, useState } from "react";
import { BARRIERS, PILOT_TASKS } from "@/lib/game/pilot";
import { chapters } from "@/lib/game/content";
import "./team-feedback.css";

export function TeamFeedback({code,offline=false}:{code:string;offline?:boolean}) {
  const [status,setStatus]=useState<"loading"|"ready"|"submitted"|"unavailable"|"error">("loading");
  const [open,setOpen]=useState(false);
  const [enjoyment,setEnjoyment]=useState(0);
  const [clarity,setClarity]=useState(0);
  const [mission,setMission]=useState(0);
  const [task,setTask]=useState("");
  const [barrier,setBarrier]=useState("");
  const [note,setNote]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const lock=useRef(false);
  const endpoint=`/api/play/${encodeURIComponent(code)}/pilot-feedback`;
  useEffect(()=>{
    const abort=new AbortController();
    setStatus("loading");
    fetch(endpoint,{cache:"no-store",signal:abort.signal}).then(async res=>{
      if(!res.ok)throw Error();
      const data=await res.json();
      if(!abort.signal.aborted)setStatus(data.submitted?"submitted":data.eligible?"ready":"unavailable");
    }).catch(()=>{if(!abort.signal.aborted)setStatus("error");});
    return()=>abort.abort();
  },[endpoint]);
  async function submit() {
    if(lock.current||offline||!enjoyment||!clarity)return;
    lock.current=true;setBusy(true);setMessage("");
    try {
      const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({enjoyment,clarity,blockedMission:mission||null,blockedTask:task||null,barrier,note})});
      const data=await res.json();
      if(!res.ok || !data.submitted)throw new Error(data.error||"Geen bevestiging ontvangen. Probeer opnieuw.");
      setStatus("submitted");setOpen(false);
    } catch (reason) {setMessage(reason instanceof Error?reason.message:"Geen verbinding. Probeer opnieuw.");}
    finally {lock.current=false;setBusy(false);}
  }
  if(status==="unavailable"||status==="loading")return null;
  return <section className="eth-team-feedback" aria-label="Korte teamfeedback">
    <h3>Hoe vonden jullie het spel?</h3>
    {status==="submitted"?<p role="status">Bedankt! Jullie teamfeedback is vastgelegd.</p>:<>
      <p>Help ons het spel verbeteren. Kies samen twee cijfers. Vrijwillig, geen invloed op jullie score.</p>
      {status==="error"&&<p role="status">De status is nog niet opgehaald. Jullie kunnen feedback proberen te versturen; de server voorkomt dubbele inzendingen.</p>}
      {!open?<button className="btn btn-primary" type="button" onClick={()=>setOpen(true)}>Geef jullie feedback</button>:
        <form onSubmit={event=>{event.preventDefault();void submit();}}>
          <fieldset disabled={busy}>
            <FeedbackRating label="Hoe leuk was het spel?" value={enjoyment} onChange={setEnjoyment}/>
            <FeedbackRating label="Hoe duidelijk waren de opdrachten?" value={clarity} onChange={setClarity}/>
            <details><summary>Waar kunnen we verbeteren? (optioneel)</summary>
              <label>Missie<select value={mission} onChange={event=>{setMission(Number(event.target.value));setTask("");}}><option value={0}>Geen specifieke missie</option>{chapters.map(ch=><option key={ch.id} value={ch.id}>{ch.id}. {ch.title}</option>)}</select></label>
              {mission>0&&<label>Opdracht<select value={task} onChange={event=>setTask(event.target.value)}><option value="">Geen specifieke opdracht</option>{PILOT_TASKS.filter(t=>t.mission===mission).map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select></label>}
              <label>Wat ging lastig?<select value={barrier} onChange={event=>setBarrier(event.target.value)}>{BARRIERS.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
              <label>Opmerking <textarea rows={2} maxLength={250} value={note} onChange={event=>setNote(event.target.value)} placeholder="Geen namen of persoonlijke gegevens"/></label>
            </details>
          </fieldset>
          {offline&&<p role="status">Geen verbinding. Jullie kunnen straks opnieuw proberen of de instructeur aanspreken.</p>}
          {message&&<p role="alert">{message}</p>}
          <div className="eth-feedback-actions"><button type="submit" className="btn btn-primary" disabled={busy||offline||!enjoyment||!clarity}>{busy?"Versturen…":"Feedback versturen"}</button><button type="button" className="btn" disabled={busy} onClick={()=>setOpen(false)}>Sluiten</button></div>
        </form>}
    </>}
  </section>;
}
export function FeedbackRating({label,value,onChange}:{label:string;value:number;onChange:(n:number)=>void}) {
  return <fieldset className="eth-feedback-rating"><legend>{label}</legend><div>{Array.from({length:10},(_,i)=>i+1).map(n=><button key={n} type="button" className={`btn${value===n?" chosen":""}`} aria-pressed={value===n} aria-label={`${label} ${n} van 10`} onClick={()=>onChange(n)}>{n}</button>)}</div><small>1 = helemaal niet · 10 = heel erg</small></fieldset>;
}
