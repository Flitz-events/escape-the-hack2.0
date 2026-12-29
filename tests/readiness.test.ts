import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { sql, type Sql } from "../lib/db/sql";
import { storageReadiness } from "../lib/db/readiness";
import { releaseMedia } from "../lib/game/media";

const dir = mkdtempSync(path.join(os.tmpdir(), "eth-readiness-"));
process.env.SQLITE_PATH = path.join(dir, "game.sqlite");
process.env.DATABASE_URL = "";

test("Nieuwe database meldt alle vereiste tabellen en kolommen gereed", async () => {
  assert.deepEqual(await storageReadiness(sql), { ok: true, storage: "ready", schema: "ready" });
});

test("Controle leest geen teamgegevens en schrijft niets", async () => {
  const queries: string[] = [];
  const db: Sql = {
    async all<T>(statement: string) { queries.push(statement); return [] as T[]; },
    async get<T>(statement: string) { queries.push(statement); return { ok: 1 } as T; },
    async run() { throw new Error("Onverwachte schrijfactie"); },
  };
  assert.equal((await storageReadiness(async () => db)).ok, true);
  assert.equal(queries.length, 5);
  for (const statement of queries.slice(1)) assert.match(statement, /^SELECT .+ FROM (sessions|teams|time_adjustments|pilot_feedback) WHERE 1=0$/);
});

test("Verbinding zonder volledig schema is niet gereed en geeft geen intern detail", async () => {
  const db = new DatabaseSync(":memory:");
  try {
    const connector: Sql = {
      async all<T>(statement: string) { return db.prepare(statement).all() as T[]; },
      async get<T>(statement: string) { return db.prepare(statement).get() as T; },
      async run() { throw new Error("Onverwachte schrijfactie"); },
    };
    assert.deepEqual(await storageReadiness(async () => connector), { ok: false, storage: "ready", schema: "not_ready", error: "Databaseschema niet gereed." });
  } finally { db.close(); }
});

test("Ontbrekende opslag geeft alleen een generieke melding", async () => {
  assert.deepEqual(await storageReadiness(async () => { throw new Error("intern"); }), { ok: false, storage: "not_ready", error: "Opslag is niet bereikbaar." });
});

test("Media-inventaris bevat 6 KADE, 5 NORA, 1 stemtest, 3 muziek en 3 video's", () => {
  assert.equal(releaseMedia.length, 18);
  assert.equal(new Set(releaseMedia.map((asset) => asset.path)).size, 18);
  assert.equal(releaseMedia.filter((asset) => asset.type === "audio/").length, 15);
  assert.equal(releaseMedia.filter((asset) => asset.type === "video/").length, 3);
});
