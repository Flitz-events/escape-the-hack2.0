import type { ReactNode } from "react";

export function TaskFeedback({message,tone,onDismiss,onHelp}:{message:ReactNode;tone:"retry"|"success"|"info";onDismiss?:()=>void;onHelp?:()=>void}) {
  if(!message)return null;
  return <div className={`eth-task-feedback ${tone}`} role="status">
    <span className="eth-feedback-icon" aria-hidden="true">{tone==="success"?"✓":tone==="retry"?"!":"i"}</span>
    <div className="eth-feedback-copy">{tone==="retry"&&<strong>Controleer jullie keuze.</strong>}{tone==="success"&&<strong>Opdracht voltooid</strong>}<p>{message}</p></div>
    {tone==="retry"&&onHelp&&<button type="button" className="btn eth-feedback-action" onClick={onHelp}>Help ons verder</button>}
    {tone==="success"&&onDismiss&&<button type="button" className="btn eth-feedback-action" onClick={onDismiss} aria-label="Succesbericht sluiten">Sluiten</button>}
  </div>;
}
