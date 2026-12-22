import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { getWorkspaceUserFromRequest } from "@/lib/workspace";
import { validateContent, validateTitle } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const user = await getWorkspaceUserFromRequest(_request);
  if (!user) return NextResponse.json({ error: "Enter a valid company email first." }, { status: 400 });
  const { id } = await params;

  const sql = getSql();
  const [document] = await sql`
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
    WHERE d.id = ${id}
      AND d.workspace_domain = ${user.domain}
      AND (d.owner_email = ${user.email} OR access.email = ${user.email})
  `;
  if (!document) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
  return NextResponse.json({ document });
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const user = await getWorkspaceUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Enter a valid company email first." }, { status: 400 });
  const { id } = await params;
  const body: unknown = await request.json();
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Document updates must be an object." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const hasTitle = Object.hasOwn(input, "title");
  const hasContent = Object.hasOwn(input, "content");
  if (!hasTitle && !hasContent) {
    return NextResponse.json({ error: "Provide a title or document content." }, { status: 400 });
  }

  const title = hasTitle ? validateTitle(input.title) : undefined;
  const content = hasContent ? validateContent(input.content) : undefined;
  if (hasTitle && !title) {
    return NextResponse.json({ error: "Title must be between 1 and 120 characters." }, { status: 400 });
  }
  if (hasContent && content === null) {
    return NextResponse.json({ error: "Document content is too large or invalid." }, { status: 400 });
  }

  const sql = getSql();
  const [updated] = await sql`
    UPDATE documents AS d
    SET
      title = COALESCE(${title ?? null}, d.title),
      content = COALESCE(${content ?? null}, d.content),
      updated_at = NOW(),
      updated_by_email = ${user.email}
    WHERE d.id = ${id}
      AND d.workspace_domain = ${user.domain}
      AND (
        d.owner_email = ${user.email}
        OR EXISTS (
          SELECT 1 FROM document_shares AS access
          WHERE access.document_id = d.id
            AND access.email = ${user.email}
            AND access.role = 'editor'
        )
      )
    RETURNING
      d.id,
      d.title,
      d.content,
      d.owner_email,
      d.updated_at,
      d.updated_by_email,
      (SELECT display_name FROM collab_users WHERE email = d.updated_by_email) AS updated_by_name
  `;
  if (!updated) {
    return NextResponse.json({ error: "Document not found or you do not have edit access." }, { status: 404 });
  }
  return NextResponse.json({ document: updated });
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const user = await getWorkspaceUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Enter a valid company email first." }, { status: 400 });
  const { id } = await params;
  const sql = getSql();
  const deleted = await sql`
    DELETE FROM documents
    WHERE id = ${id}
      AND workspace_domain = ${user.domain}
      AND owner_email = ${user.email}
    RETURNING id
  `;
  if (deleted.length === 0) {
    return NextResponse.json({ error: "Document not found or you are not the owner." }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
