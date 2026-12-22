import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { getWorkspaceUserFromRequest } from "@/lib/workspace";

export async function GET(request: Request) {
  const user = await getWorkspaceUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Enter a valid company email first." }, { status: 400 });
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2) return NextResponse.json({ users: [] });

  const sql = getSql();
  const users = await sql`
    SELECT email, display_name AS name
    FROM collab_users
    WHERE workspace_domain = ${user.domain}
      AND email <> ${user.email}
      AND (email ILIKE ${`%${query}%`} OR display_name ILIKE ${`%${query}%`})
    ORDER BY display_name, email
    LIMIT 10
  `;
  return NextResponse.json({ users });
}
