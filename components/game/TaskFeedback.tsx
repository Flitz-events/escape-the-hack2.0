import type { ReactNode } from "react";

export function TaskFeedback({message,tone}:{message:ReactNode;tone:"retry"|"success"|"info"}) {
  if(!message)return null;
  return <div className={`eth-task-feedback ${tone}`} role="status">
    <span className="eth-feedback-icon" aria-hidden="true">{tone==="success"?"✓":tone==="retry"?"!":"i"}</span>
    <div>{tone==="retry"&&<strong>Controleer jullie keuze.</strong>}<p>{message}</p></div>
  </div>;
}
