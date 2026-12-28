import { documentGuard } from "@/lib/document-access";
import { getDocument, privateHeaders } from "@/lib/documenten";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{id:string}> }) {
  const denied = await documentGuard();
  if (denied) return denied;
  const { id } = await context.params;
  try {
    const doc = await getDocument(id);
    if (!doc) return new Response("Document niet gevonden.", { status:404, headers:privateHeaders });
    const preview = new URL(request.url).searchParams.get("preview") === "1" && doc.mime.startsWith("text/plain");
    return new Response(new Uint8Array(doc.bytes), {
      headers: {
        ...privateHeaders,
        "Content-Type":doc.mime,
        "Content-Disposition": `${preview ? "inline" : "attachment"}; filename="${doc.entry.file}"`,
        "Content-Length":String(doc.bytes.length),
      },
    });
  } catch {
    return new Response("Document niet beschikbaar.", { status:404, headers:privateHeaders });
  }
}
