import "server-only";
import { adminGuard } from "./http";
import { privateHeaders } from "./documenten";

// Unlike local demo administration, private documents must never be readable
// using the known development fallback password.
export async function documentGuard() {
  if (!process.env["ADMIN_PASSWORD"]?.trim()) {
    return Response.json({ ok:false, error:"Stel een eigen ADMIN_PASSWORD in voor het privé-documentencentrum." }, { status:503, headers:privateHeaders });
  }
  const denied = await adminGuard();
  if (denied) for (const [k,v] of Object.entries(privateHeaders)) denied.headers.set(k,v);
  return denied;
}
