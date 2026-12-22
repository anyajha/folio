import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { getWorkspaceUserFromRequest } from "@/lib/workspace";
import { getEmailDomain, isShareRole, normalizeEmail } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const user = await getWorkspaceUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Enter a valid company email first." }, { status: 400 });
  const { id } = await params;
  const body: unknown = await request.json();
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Add a teammate to share with." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const email = normalizeEmail(input.email);
  const role = input.role;
  if (!email) {
    return NextResponse.json({ error: "Enter a valid teammate email." }, { status: 400 });
  }
  if (email === user.email) {
    return NextResponse.json({ error: "You already own this document." }, { status: 400 });
  }
  if (getEmailDomain(email) !== user.domain) {
    return NextResponse.json({ error: "You can only share with people in your company workspace." }, { status: 403 });
  }
  if (!isShareRole(role)) {
    return NextResponse.json({ error: "Choose viewer or editor access." }, { status: 400 });
  }

  const sql = getSql();
  const [teammate] = await sql`
    SELECT email FROM collab_users
    WHERE email = ${email} AND workspace_domain = ${user.domain}
  `;
  if (!teammate) {
    return NextResponse.json({ error: "Search and select a teammate from your workspace." }, { status: 404 });
  }
  const owned = await sql`
    SELECT id FROM documents
    WHERE id = ${id}
      AND workspace_domain = ${user.domain}
      AND owner_email = ${user.email}
  `;
  if (owned.length === 0) {
    return NextResponse.json({ error: "Only the owner can manage sharing." }, { status: 403 });
  }
  await sql`
    INSERT INTO document_shares (document_id, email, role)
    VALUES (${id}, ${email}, ${role})
    ON CONFLICT (document_id, email)
    DO UPDATE SET
      role = EXCLUDED.role,
      granted_at = NOW(),
      notification_read_at = NULL
  `;
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const user = await getWorkspaceUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Enter a valid company email first." }, { status: 400 });
  const { id } = await params;
  const url = new URL(request.url);
  const email = normalizeEmail(url.searchParams.get("email"));
  if (!email) {
    return NextResponse.json({ error: "Choose a valid teammate account." }, { status: 400 });
  }
  const sql = getSql();
  const deleted = await sql`
    DELETE FROM document_shares AS share
    USING documents AS document
    WHERE share.document_id = document.id
      AND share.document_id = ${id}
      AND share.email = ${email}
      AND document.workspace_domain = ${user.domain}
      AND document.owner_email = ${user.email}
    RETURNING share.email
  `;
  if (deleted.length === 0) {
    return NextResponse.json({ error: "That share was not found." }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
