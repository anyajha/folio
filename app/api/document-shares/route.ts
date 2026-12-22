import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { getWorkspaceUserFromRequest } from "@/lib/workspace";
import { getEmailDomain, isShareRole, normalizeEmail } from "@/lib/validation";

export async function POST(request: Request) {
  const user = await getWorkspaceUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Enter a valid company email first." }, { status: 400 });
  const body: unknown = await request.json();
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Select documents and a teammate to share with." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const email = normalizeEmail(input.email);
  const role = input.role;
  const rawDocumentIds = input.document_ids;
  if (
    !Array.isArray(rawDocumentIds)
    || rawDocumentIds.length === 0
    || rawDocumentIds.length > 100
    || rawDocumentIds.some((id) => typeof id !== "string" || id.length === 0)
  ) {
    return NextResponse.json({ error: "Select between 1 and 100 documents to share." }, { status: 400 });
  }
  const documentIds = [...new Set(rawDocumentIds)];

  if (!email) {
    return NextResponse.json({ error: "Enter a valid teammate email." }, { status: 400 });
  }
  if (email === user.email) {
    return NextResponse.json({ error: "You already own these documents." }, { status: 400 });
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
    SELECT id
    FROM documents
    WHERE owner_email = ${user.email}
      AND workspace_domain = ${user.domain}
      AND id = ANY(${documentIds}::text[])
  `;
  if (owned.length !== documentIds.length) {
    return NextResponse.json({ error: "You can only share documents you own." }, { status: 403 });
  }
  const shared = await sql`
    INSERT INTO document_shares (document_id, email, role)
    SELECT document_id, ${email}, ${role}
    FROM unnest(${documentIds}::text[]) AS selected(document_id)
    ON CONFLICT (document_id, email)
    DO UPDATE SET
      role = EXCLUDED.role,
      granted_at = NOW(),
      notification_read_at = NULL
    RETURNING document_id
  `;
  return NextResponse.json({ success: true, shared_count: shared.length });
}
