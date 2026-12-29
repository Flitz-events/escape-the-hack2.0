"use client";
import { useState, useEffect, useRef, useId, type ReactNode } from "react";
import { firstMissingStep, questionStepAction, questionReviewLabel } from "@/lib/game/guided-ui";

export type QuestionStep={label:string;summary:string;filled:boolean;content:ReactNode};
export function QuestionStepper({steps,submitLabel,busy,solved,onSubmit}:{steps:QuestionStep[];submitLabel:string;busy:boolean;solved:boolean;onSubmit:()=>void}) {
  const [cursor,setIndex]=useState(0);
  const index=Math.min(cursor,steps.length);
  const review=index===steps.length;
  const active=steps[index];
  const filled=steps.map(step=>step.filled);
  const action=questionStepAction(index,filled);
  const count=action.count;
  const reviewLabel=questionReviewLabel(index,filled);
  const ready=count===steps.length;
  const helpId=useId();
  const missing=steps.length-count;
  const heading=useRef<HTMLHeadingElement>(null);
  const previous=useRef(index);
  useEffect(()=>{
    if(previous.current!==index){
      const target=heading.current;
      if(target){
        target.focus({preventScroll:true});
        // Only scroll the nearest actually scrollable parent, not the entire tablet viewport.
        let parent=target.parentElement;
        while(parent){
          const style=window.getComputedStyle(parent);
          if(/auto|scroll/.test(style.overflowY)&&parent.scrollHeight>parent.clientHeight+1){
            parent.scrollTop+=target.getBoundingClientRect().top-parent.getBoundingClientRect().top-8;
            break;
          }
          parent=parent.parentElement;
        }
      }
      previous.current=index;
    }
  },[index]);
  return <section className="eth-stepper" aria-label="Vragen stap voor stap">
    <header className="eth-stepper-head"><h3 ref={heading} tabIndex={-1}>{review?"Jullie antwoordoverzicht":`Vraag ${index+1} van ${steps.length} · ${active.label}`}</h3>
      <span aria-live="polite">{count}/{steps.length} ingevuld · nog niet beoordeeld</span><progress value={count} max={steps.length} aria-label="Ingevulde vragen"/>
      <nav className="eth-step-jump" aria-label="Ga naar een vraag">
        {steps.map((step,n)=><button key={n} className={index===n?"current":step.filled?"answered":""} type="button" disabled={busy}
          aria-current={index===n?"step":undefined} aria-label={`Vraag ${n+1}: ${step.filled?"ingevuld":"nog open"}`} onClick={()=>setIndex(n)}>{n+1}{step.filled&&<span aria-hidden="true">•</span>}</button>)}
      </nav>
    </header>
    {review?<div className="eth-stepper-review"><p className="eth-review-notice" role="status">{ready?"Alle vragen ingevuld. Bekijk je keuzes en dien ze daarna in om te controleren of ze kloppen.":`Nog ${missing} ${missing===1?"vraag":"vragen"} invullen voordat jullie kunnen indienen.`}</p>{steps.map((step,i)=><div key={step.label}><span><b>{step.label}</b><small>{step.summary||"Nog niet ingevuld"}</small></span><button className="btn" type="button" disabled={busy} onClick={()=>setIndex(i)}>Wijzigen</button></div>)}</div>:active.content}
    <footer className="eth-stepper-nav">
      <button className="btn" type="button" disabled={index===0||busy} onClick={()=>setIndex(Math.max(0,index-1))}>Vorige vraag</button>
      {action.kind==="submit"?<button className="btn btn-mint" type="button" disabled={busy||solved||!action.enabled} onClick={onSubmit}>{busy?"Bezig met indienen…":submitLabel}</button>:
        action.kind==="missing"?<button className="btn btn-mint" type="button" disabled={busy} onClick={()=>setIndex(firstMissingStep(filled))}>Naar eerste open vraag</button>:
          <button className="btn btn-mint" type="button" disabled={busy||!action.enabled} aria-describedby={!action.enabled?helpId:undefined} onClick={()=>setIndex(index+1)}>{action.kind==="review"?"Bekijk jullie keuzes":"Volgende vraag"}</button>}
      {reviewLabel&&<button className="btn btn-ghost" type="button" disabled={busy} onClick={()=>setIndex(steps.length)}>{reviewLabel}</button>}
      {!review&&!action.enabled&&<small id={helpId} style={{flexBasis:"100%",color:"#c5deeb"}}>Kies eerst een antwoord om verder te gaan.</small>}
    </footer>
  </section>;
}
