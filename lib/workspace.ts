import { ensureSchema, ensureWorkspaceUser } from "@/lib/db";
import { getEmailDomain, normalizeEmail } from "@/lib/validation";

export type WorkspaceUser = {
  email: string;
  name: string;
  domain: string;
};

function displayNameFor(email: string) {
  return email.split("@")[0].split(/[._-]+/).filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

export async function getWorkspaceUserFromRequest(request: Request): Promise<WorkspaceUser | null> {
  const email = normalizeEmail(request.headers.get("x-folio-user-email"));
  if (!email) return null;
  const domain = getEmailDomain(email);
  const name = displayNameFor(email);
  await ensureSchema();
  await ensureWorkspaceUser(email, name, domain);
  return { email, name, domain };
}
