import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { convertImportedFile, getImportFormat, MAX_IMPORT_SIZE } from "@/lib/document-import";
import { getSql } from "@/lib/db";
import { getWorkspaceUserFromRequest } from "@/lib/workspace";
import { validateContent, validateTitle } from "@/lib/validation";

export async function POST(request: Request) {
  const user = await getWorkspaceUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Enter a valid company email first." }, { status: 400 });
  const form = await request.formData();
  const file = form.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Choose a .txt, .md, or .docx file to import." }, { status: 400 });
  }
  const format = getImportFormat(file.name);
  if (!format) {
    return NextResponse.json({ error: "Supported files are .txt, .md, and .docx." }, { status: 400 });
  }
  if (file.size > MAX_IMPORT_SIZE) {
    return NextResponse.json({ error: "Files must be smaller than 1 MB." }, { status: 400 });
  }

  let html: string;
  try {
    html = await convertImportedFile(format, await file.arrayBuffer());
  } catch {
    return NextResponse.json({ error: "We couldn't read that file. Check that it is a valid, unprotected document." }, { status: 400 });
  }
  const content = validateContent(html);
  if (content === null) {
    return NextResponse.json({ error: "Imported content is too large or invalid." }, { status: 400 });
  }

  const title = validateTitle(file.name.replace(/\.(txt|md|docx)$/i, "").slice(0, 120))
    ?? "Imported notes";
  const sql = getSql();
  const [document] = await sql`
    INSERT INTO documents (id, title, content, owner_email, workspace_domain, updated_by_email)
    VALUES (${randomUUID()}, ${title}, ${content}, ${user.email}, ${user.domain}, ${user.email})
    RETURNING id, title, content, owner_email, updated_at, updated_by_email
  `;
  return NextResponse.json({ document }, { status: 201 });
}
