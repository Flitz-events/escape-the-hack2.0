"use client";

export function EasyGuide({ guide }: { guide: { title: string; action: string; text: string; steps: string[] } }) {
  return (
    <details className="easy-guide" open>
      <summary>Stap-voor-stap hulp · {guide.title}</summary>
      <p>Lees steeds één aanwijzing en probeer het daarna opnieuw. Deze begeleiding is onderdeel van Awareness eenvoudig.</p>
      <ol>
        {guide.steps.map((step) => <li key={step}>{step}</li>)}
      </ol>
    </details>
  );
}
