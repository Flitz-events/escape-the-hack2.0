"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import "./documenten.css";

type Entry = { id:string; title:string; category:string; summary:string; status:string; format:string; available:boolean; preview:boolean };
type Catalog = { installed:boolean; version?:string; documents:Entry[]; message?:string };
type Screen = "loading" | "login" | "ready" | "error";

function H({ text }: { text:string }) {
  // Plain text only: never render arbitrary HTML from document files.
  return <div className="dc-text">{text.split(/\r?\n/).map((line,i) => {
    if (line.startsWith("# ")) return <h2 key={i}>{line.slice(2)}</h2>;
    if (line.startsWith("## ")) return <h3 key={i}>{line.slice(3)}</h3>;
    if (line.startsWith("### ")) return <h4 key={i}>{line.slice(4)}</h4>;
    if (line.startsWith("- ") || line.startsWith("* ")) return <p className="dc-bullet" key={i}>• {line.slice(2)}</p>;
    if (!line.trim()) return null;
    return <p key={i}>{line}</p>;
  })}</div>;
}

export function DocumentCenter() {
  const [screen,setScreen] = useState<Screen>("loading");
  const [catalog,setCatalog] = useState<Catalog | null>(null);
  const [password,setPassword] = useState("");
  const [error,setError] = useState("");
  const [pending,setPending] = useState(false);
  const [query,setQuery] = useState("");
  const [category,setCategory] = useState("Alles");
  const [active,setActive] = useState<Entry | null>(null);
  const [body,setBody] = useState("");
  const [previewLoading,setPreviewLoading] = useState(false);
  const [previewError,setPreviewError] = useState("");
  const previewRef = useRef<HTMLElement | null>(null);
  const previewSeq = useRef(0);
  const catalogSeq = useRef(0);
  const closePreview = () => { previewSeq.current++; setActive(null); setBody(""); setPreviewError(""); setPreviewLoading(false); };
  const clearPrivate = useCallback(() => {
    previewSeq.current++;
    setCatalog(null); setActive(null); setBody(""); setPreviewError(""); setPreviewLoading(false);
  }, []);

  const load = useCallback(async () => {
    const seq = ++catalogSeq.current;
    try {
      const response = await fetch("/api/admin/documenten",{cache:"no-store"});
      if (seq !== catalogSeq.current) return;
      if (response.status === 401) { clearPrivate(); setScreen("login"); return; }
      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        if (seq !== catalogSeq.current) return;
        clearPrivate(); setError(typeof problem?.error === "string" ? problem.error : "Beheer is niet beschikbaar. Controleer de serverinstellingen."); setScreen("error"); return;
      }
      const data = await response.json() as Catalog;
      if (seq !== catalogSeq.current) return;
      setCatalog(data); setError(""); setScreen("ready");
    } catch { if (seq === catalogSeq.current) { clearPrivate(); setError("Geen verbinding met de spelserver."); setScreen("error"); } }
  },[clearPrivate]);

  useEffect(() => {
    void load();
    const check = () => { if (document.visibilityState === "visible") void load(); };
    window.addEventListener("pageshow",check);
    window.addEventListener("focus",check);
    const poll=window.setInterval(check,60000);
    document.addEventListener("visibilitychange",check);
    return () => { catalogSeq.current++; previewSeq.current++; window.removeEventListener("pageshow",check); window.removeEventListener("focus",check); window.clearInterval(poll); document.removeEventListener("visibilitychange",check); };
  },[load]);

  async function login(event:FormEvent) {
    event.preventDefault(); setPending(true); setError("");
    try {
      const response = await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password})});
      const data = await response.json().catch(() => null);
      if (!response.ok) { setError(data?.error ?? "Inloggen is niet gelukt."); return; }
      setPassword(""); await load();
    } catch { setError("Geen verbinding met de spelserver."); }
    finally { setPending(false); }
  }
  async function logout() {
    catalogSeq.current++; clearPrivate(); setScreen("loading"); setPending(true);
    try {
      const response = await fetch("/api/admin/logout",{method:"POST"});
      if (!response.ok) throw new Error();
      setError(""); setScreen("login");
    } catch { setError("Afmelden kon niet worden bevestigd. Sluit dit venster en probeer opnieuw."); setScreen("error"); }
    finally { setPending(false); }
  }
  async function open(entry:Entry) {
    if (!entry.available || !entry.preview) return;
    const seq = ++previewSeq.current;
    setActive(entry); setBody(""); setPreviewError(""); setPreviewLoading(true);
    try {
      const response = await fetch(`/api/admin/documenten/${entry.id}?preview=1`,{cache:"no-store"});
      if (seq !== previewSeq.current) return;
      if (response.status === 401) { clearPrivate(); setScreen("login"); return; }
      if (!response.ok) { setPreviewError("Document niet beschikbaar."); return; }
      const text = await response.text();
      if (seq === previewSeq.current) setBody(text);
    } catch { if (seq === previewSeq.current) setPreviewError("Document kon niet worden geladen."); }
    finally { if (seq === previewSeq.current) setPreviewLoading(false); }
  }
  useEffect(()=>{
    if(active) previewRef.current?.scrollIntoView({block:"start",behavior:"instant"});
  },[active?.id]);
  const categories = useMemo(() => ["Alles",...new Set(catalog?.documents.map(d=>d.category) ?? [])],[catalog]);
  const filtered = useMemo(() => (catalog?.documents ?? []).filter(d =>
    (category==="Alles" || d.category===category) &&
    `${d.title} ${d.summary} ${d.category} ${d.status}`.toLowerCase().includes(query.trim().toLowerCase())
  ),[catalog,query,category]);

  const quickIds = ["masterspelboek","antwoorden","evenementdraaiboek","storingshandleiding"];
  const quick = quickIds.map(id=>catalog?.documents.find(d=>d.id===id && d.available)).filter((d):d is Entry=>Boolean(d));
  return <main className="dc">
    <header className="dc-top">
      <div><p className="dc-kicker">Flitz-events / Game Control</p><h1>Documentencentrum</h1></div>
      <nav aria-label="Navigatie"><a href="/">Startscherm</a><a href="/admin">Game Control</a>
        {screen==="ready" && <button type="button" onClick={()=>void logout()} disabled={pending}>Afmelden</button>}
      </nav>
    </header>
    {screen==="loading" && <p role="status">Documentencentrum laden…</p>}
    {screen==="login" && <form className="dc-login" onSubmit={login}>
      <h2>Instructeurstoegang</h2><p>Log in met het bestaande beheerwachtwoord.</p>
      <label htmlFor="dc-password">Wachtwoord</label>
      <input id="dc-password" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required />
      {error && <p className="dc-error" role="alert">{error}</p>}
      <button className="dc-primary" type="submit" disabled={pending}>{pending?"Inloggen…":"Documenten openen"}</button>
    </form>}
    {screen==="error" && <section className="dc-panel"><p role="alert">{error}</p><button type="button" onClick={()=>void load()}>Opnieuw proberen</button></section>}
    {screen==="ready" && catalog && <>
      {!catalog.installed ? <section className="dc-panel"><h2>Documenten nog niet geïnstalleerd</h2><p>{catalog.message}</p><button onClick={()=>void load()} type="button">Opnieuw controleren</button></section> :
        <>
          <div className="dc-overview"><div><strong>{catalog.documents.filter(d=>d.available).length} / {catalog.documents.length} documenten</strong><p>Privé voor instructeurs. Pakketversie: {catalog.version}</p></div><button onClick={()=>void load()} type="button">Vernieuwen</button></div>
          {quick.length>0 && <section className="dc-quick"><h2>Snel naar</h2><div className="dc-quick-grid">{quick.map(d=><article key={d.id}><strong>{d.title}</strong>{d.preview?<button type="button" onClick={()=>void open(d)}>Bekijken</button>:<a className="dc-button" href={`/api/admin/documenten/${d.id}`}>Download {d.format}</a>}</article>)}</div></section>}
          <div className="dc-tools"><label>Zoek een document<input type="search" placeholder="Zoek op titel, onderwerp…" value={query} onChange={e=>setQuery(e.target.value)} /></label>
            <label>Categorie<select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label></div>
          <div className="dc-filter-summary"><span role="status">{filtered.length} van {catalog.documents.length} documenten</span>{(query || category!=="Alles") && <button type="button" onClick={()=>{setQuery("");setCategory("Alles");}}>Filters wissen</button>}</div>
          {active && <section ref={previewRef} className="dc-preview" aria-label="Documentweergave">
            <div className="dc-preview-head"><div><p className="dc-kicker">{active.category} / {active.status}</p><h2>{active.title}</h2></div><div className="dc-actions"><a className="dc-button" href={`/api/admin/documenten/${active.id}`}>Download</a><button type="button" onClick={closePreview}>Sluiten</button></div></div>
            {previewLoading?<p role="status">Document laden…</p>:previewError?<p role="alert">{previewError}</p>:<H text={body}/>}
          </section>}
          <div className="dc-list" aria-label="Documenten">
            {filtered.map(d=><article key={d.id} className="dc-card">
              <div className="dc-card-meta"><span>{d.category}</span><span className={d.status==="Actueel"?"dc-tag good":"dc-tag"}>{d.status}</span></div>
              <h2>{d.title}</h2><p>{d.summary}</p>
              <div className="dc-actions">{d.available ? <>{d.preview && <button className="dc-primary" type="button" onClick={()=>void open(d)}>Bekijken</button>}<a className="dc-button" href={`/api/admin/documenten/${d.id}`}>Download {d.format}</a></> : <span className="dc-error">Bestand ontbreekt</span>}</div>
            </article>)}
            {filtered.length===0 && <p>Geen documenten gevonden. Pas je zoekterm of categorie aan.</p>}
          </div>
        </>}
    </>}
  </main>;
}
