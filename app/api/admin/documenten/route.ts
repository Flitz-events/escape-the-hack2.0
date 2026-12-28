import { documentGuard } from "@/lib/document-access";
import { listDocuments, privateHeaders } from "@/lib/documenten";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await documentGuard();
  if (denied) return denied;
  try {
    const docs = await listDocuments();
    return Response.json({ ok:true, installed:true, ...docs }, { headers:privateHeaders });
  } catch {
    return Response.json({ ok:true, installed:false, documents:[], message:"Het privé-documentenpakket is nog niet geïnstalleerd of het register is ongeldig. Neem contact op met de beheerder." }, { headers:privateHeaders });
  }
}
