"use client";
import { StepGuide } from "./StepGuide";

export function EasyGuide({ guide }: { guide: { title: string; action: string; text: string; steps: string[] } }) {
  return (
    <details className="easy-guide" open>
      <summary>Stap-voor-stap hulp · {guide.title}</summary>
      <p>Lees steeds één aanwijzing en probeer het daarna opnieuw. Deze begeleiding is onderdeel van Awareness eenvoudig.</p>
      <StepGuide key={guide.title} label="Extra begeleiding" steps={guide.steps} />
    </details>
  );
}
