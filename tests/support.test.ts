import test from "node:test";
import assert from "node:assert/strict";
import { attentionReason } from "../lib/game/presence";
test("dashboard onderscheidt hulpvraag, verbinding en mogelijk vastlopen",()=>{
  const base={status:"playing",office:false,presence:"online" as const,activityAgeSec:120,support:{kind:"task",request:null}};
  assert.equal(attentionReason("live",base),"thinking");
  assert.equal(attentionReason("live",{...base,activityAgeSec:119}),null);
  assert.equal(attentionReason("live",{...base,office:true}),null);
  assert.equal(attentionReason("live",{...base,support:{kind:"scene",request:null}}),null);
  assert.equal(attentionReason("live",{...base,presence:"offline"}),"connection");
  assert.equal(attentionReason("paused",{...base,presence:"offline"}),null);
  const help={...base,presence:"offline" as const,support:{kind:"task",request:{acknowledgedAt:null}}};
  assert.equal(attentionReason("live",help),"help");
  assert.equal(attentionReason("paused",help),"help");
  assert.equal(attentionReason("ended",help),null);
});
