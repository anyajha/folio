import { NextResponse } from "next/server";
import { ensureSchema, ensureWorkspaceUser } from "@/lib/db";
import { getEmailDomain, normalizeEmail } from "@/lib/validation";

function displayNameFor(email: string) {
  return email.split("@")[0].split(/[._-]+/).filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

export async function POST(request: Request) {
  const body: unknown = await request.json();
  if (!body || typeof body !== "object" || !("email" in body)) {
    return NextResponse.json({ error: "Enter your company email." }, { status: 400 });
  }
  const email = normalizeEmail(body.email);
  if (!email) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  const domain = getEmailDomain(email);
  const name = displayNameFor(email);
  await ensureSchema();
  await ensureWorkspaceUser(email, name, domain);
  return NextResponse.json({ user: { email, name, domain } });
}
