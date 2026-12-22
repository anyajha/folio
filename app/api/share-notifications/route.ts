import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { getWorkspaceUserFromRequest } from "@/lib/workspace";

export async function GET(request: Request) {
  const user = await getWorkspaceUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Enter a valid company email first." }, { status: 400 });

  const sql = getSql();
  const notifications = await sql`
    SELECT
      share.document_id,
      document.title,
      owner.display_name AS owner_name,
      share.role,
      share.granted_at
    FROM document_shares AS share
    JOIN documents AS document ON document.id = share.document_id
    JOIN collab_users AS owner ON owner.email = document.owner_email
    WHERE share.email = ${user.email}
      AND document.workspace_domain = ${user.domain}
      AND share.notification_read_at IS NULL
    ORDER BY share.granted_at, share.document_id
  `;
  return NextResponse.json({ notifications });
}

export async function PATCH(request: Request) {
  const user = await getWorkspaceUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Enter a valid company email first." }, { status: 400 });
  const body: unknown = await request.json();
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "A share notification is required." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const documentId = typeof input.document_id === "string" ? input.document_id : "";
  if (!documentId) {
    return NextResponse.json({ error: "A share notification is required." }, { status: 400 });
  }

  const sql = getSql();
  const updated = await sql`
    UPDATE document_shares AS share
    SET notification_read_at = NOW()
    FROM documents AS document
    WHERE share.document_id = document.id
      AND share.document_id = ${documentId}
      AND share.email = ${user.email}
      AND document.workspace_domain = ${user.domain}
      AND share.notification_read_at IS NULL
    RETURNING share.document_id
  `;
  if (updated.length === 0) {
    return NextResponse.json({ error: "That share notification was not found." }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
