import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { getWorkspaceUserFromRequest } from "@/lib/workspace";
import { validateContent, validateTitle } from "@/lib/validation";

export async function GET(request: Request) {
  const user = await getWorkspaceUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Enter a valid company email first." }, { status: 400 });

  const sql = getSql();
  const rows = await sql`
    SELECT
      d.id,
      d.title,
      d.content,
      d.owner_email,
      owner.display_name AS owner_name,
      d.updated_at,
      d.updated_by_email,
      COALESCE(editor.display_name, owner.display_name) AS updated_by_name,
      CASE WHEN d.owner_email = ${user.email} THEN 'owner' ELSE access.role END AS access_role,
      ARRAY(
        SELECT json_build_object('email', share.email, 'role', share.role)
        FROM document_shares AS share
        JOIN collab_users AS share_user ON share_user.email = share.email
        WHERE share.document_id = d.id
          AND share_user.workspace_domain = d.workspace_domain
        ORDER BY share.email
      ) AS shared_with
    FROM documents AS d
    JOIN collab_users AS owner ON owner.email = d.owner_email
    LEFT JOIN collab_users AS editor ON editor.email = d.updated_by_email
    LEFT JOIN document_shares AS access
      ON access.document_id = d.id AND access.email = ${user.email}
    WHERE d.workspace_domain = ${user.domain}
      AND (d.owner_email = ${user.email} OR access.email = ${user.email})
    ORDER BY d.updated_at DESC
  `;
  return NextResponse.json({ documents: rows });
}

export async function POST(request: Request) {
  const user = await getWorkspaceUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Enter a valid company email first." }, { status: 400 });
  const body: unknown = await request.json();
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "A document title is required." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const title = validateTitle(input.title);
  const content = validateContent(input.content ?? "");
  if (!title) {
    return NextResponse.json({ error: "Title must be between 1 and 120 characters." }, { status: 400 });
  }
  if (content === null) {
    return NextResponse.json({ error: "Document content is too large or invalid." }, { status: 400 });
  }

  const sql = getSql();
  const [document] = await sql`
    INSERT INTO documents (id, title, content, owner_email, workspace_domain, updated_by_email)
    VALUES (${randomUUID()}, ${title}, ${content}, ${user.email}, ${user.domain}, ${user.email})
    RETURNING id, title, content, owner_email, updated_at, updated_by_email
  `;
  return NextResponse.json({ document }, { status: 201 });
}
