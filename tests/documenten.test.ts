import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { getDocument, listDocuments, parseCatalog, readCatalog, privateHeaders } from "../lib/documenten";

const valid = {id:"test-doc", title:"Test", category:"Intern", summary:"Test document", status:"Actueel", file:"test.md"};
test("catalog validates identifiers, extensions, traversal and duplicates", () => {
  assert.equal(parseCatalog({version:"test",documents:[valid]}).documents.length,1);
  for (const file of ["../secret.md","a/b.md","C:\\secret.md","test.html","x..md","a.pdf\r\nX"]) {
    assert.throws(()=>parseCatalog({version:"test",documents:[{...valid,file}]}));
  }
  assert.throws(()=>parseCatalog({version:"test",documents:[valid,valid]}));
  assert.throws(()=>parseCatalog({version:"test",documents:[{...valid,id:"../test"}]}));
  assert.throws(()=>parseCatalog({version:"test",documents:[{...valid,status:"Onbekend"}]}));
});
test("private files are only found by catalog id; missing files and symlinks are unavailable", async () => {
  const root = await mkdtemp(path.join(tmpdir(),"eth-docs-"));
  const outside = await mkdtemp(path.join(tmpdir(),"eth-docs-other-"));
  try {
    await writeFile(path.join(root,"test.md"),"private answer");
    await writeFile(path.join(outside,"secret.md"),"do not serve");
    await symlink(path.join(outside,"secret.md"),path.join(root,"symlink.md"));
    await writeFile(path.join(root,"catalog.json"),JSON.stringify({version:"1",documents:[valid,{...valid,id:"missing",file:"missing.pdf"},{...valid,id:"symlink",file:"symlink.md"}]}));
    const catalog=await listDocuments(root);
    assert.deepEqual(catalog.documents.map(d=>d.available),[true,false,false]);
    assert.ok(!("file" in catalog.documents[0]!));
    assert.equal((await getDocument("test-doc",root))?.bytes.toString(),"private answer");
    assert.equal(await getDocument("missing",root),null);
    assert.equal(await getDocument("symlink",root),null);
    assert.equal(await getDocument("../secret",root),null);
    assert.equal(await getDocument("secret",root),null);
    assert.equal((await readCatalog(root)).version,"1");
    assert.match(privateHeaders["Cache-Control"],/no-store/);
  } finally { await rm(root,{recursive:true,force:true}); await rm(outside,{recursive:true,force:true}); }
});
