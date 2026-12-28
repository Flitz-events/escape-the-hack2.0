import { DocumentCenter } from "@/components/admin/DocumentCenter";

export const dynamic = "force-dynamic";
export const metadata = { title:"Documentencentrum | Escape the Hack", robots:{ index:false, follow:false } };

export default function DocumentsPage() {
  // This shell intentionally contains no document titles or content.
  return <DocumentCenter />;
}
