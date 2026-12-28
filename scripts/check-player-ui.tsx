import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import assert from "node:assert/strict";
import { GameToolbar } from "../components/game/GameToolbar";
import { PlayerSettings } from "../components/game/PlayerSettings";

Object.assign(globalThis, { React });
const noop = () => {};
const defaults = { office: false, finished: false, team: "Noord", mission: 1, title: "Onderzoek", done: 0, score: 200, clock: "56:59", remaining: 3419, rail: null, help: true, busy: false, audio: false, onHelp: noop, onRail: noop, onSettings: noop } as const;
for (let mission = 1; mission <= 6; mission++) {
  const html = renderToStaticMarkup(<GameToolbar {...defaults} mission={mission} done={mission-1} rail="evidence" />);
  assert.ok(html.includes(`Missie ${mission} van 6`));
  assert.equal((html.match(/aria-current="step"/g) ?? []).length, 1);
  assert.ok(html.includes('aria-expanded="true" aria-controls="eth-evidence-dossier"'));
  for (const label of ["Hulp", "Dossier", "Bewijs", "Instellingen"]) assert.ok(html.includes(label));
  assert.ok(html.includes("56:59"));
}
const office = renderToStaticMarkup(<GameToolbar {...defaults} office clock="Werkdag" />);
assert.ok(office.includes("Werkdag"));
assert.ok(!office.includes("Voortgang van zes missies"));
assert.ok(!office.includes(">Hulp<"));
const finished = renderToStaticMarkup(<GameToolbar {...defaults} mission={6} done={6} finished />);
assert.ok(!finished.includes("Instellingen"));
const settings = renderToStaticMarkup(<PlayerSettings audio={false} reading="large" onAudio={noop} onReading={noop} onClose={noop}/>);
assert.ok(settings.includes('role="dialog" aria-modal="true"'));
assert.match(settings, /<button[^>]*disabled[^>]*>Geluid testen<\/button>/);
assert.ok(settings.includes("Grotere tekst"));
console.log("Player UI markup ok — six missions, office, completed game and muted settings");
