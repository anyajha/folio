import { neon } from "@neondatabase/serverless";

const seedUsers = [
  { email: "anya@ajaia.demo", name: "Anya" },
  { email: "gautham@ajaia.demo", name: "Gautham" },
  { email: "srikanth@ajaia.demo", name: "Srikanth" },
];
export function getSql() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured. Add it to .env.local.");
  }
  return neon(connectionString);
}

export async function ensureSchema() {
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS collab_users (
      email TEXT PRIMARY KEY,
      display_name TEXT NOT NULL
    )
  `;
  await sql`
    ALTER TABLE collab_users
    ADD COLUMN IF NOT EXISTS workspace_domain TEXT
  `;
  await sql`
    UPDATE collab_users
    SET workspace_domain = split_part(email, '@', 2)
    WHERE workspace_domain IS NULL
  `;
  await sql`
    ALTER TABLE collab_users
    ALTER COLUMN workspace_domain SET NOT NULL
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
      content TEXT NOT NULL DEFAULT '',
      owner_email TEXT NOT NULL REFERENCES collab_users(email),
      workspace_domain TEXT NOT NULL DEFAULT 'ajaia.demo',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    ALTER TABLE documents
    ADD COLUMN IF NOT EXISTS workspace_domain TEXT
  `;
  await sql`
    UPDATE documents AS document
    SET workspace_domain = owner.workspace_domain
    FROM collab_users AS owner
    WHERE owner.email = document.owner_email
      AND document.workspace_domain IS NULL
  `;
  await sql`
    ALTER TABLE documents
    ALTER COLUMN workspace_domain SET NOT NULL
  `;
  await sql`
    ALTER TABLE documents
    ADD COLUMN IF NOT EXISTS updated_by_email TEXT REFERENCES collab_users(email)
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS document_shares (
      document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      email TEXT NOT NULL REFERENCES collab_users(email),
      role TEXT NOT NULL CHECK (role IN ('viewer', 'editor')),
      granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (document_id, email)
    )
  `;
  await sql`
    ALTER TABLE document_shares
    ADD COLUMN IF NOT EXISTS notification_read_at TIMESTAMPTZ
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS documents_owner_updated_idx
    ON documents(owner_email, updated_at DESC)
  `;
  await Promise.all(seedUsers.map(async (user) => {
    await sql`
      INSERT INTO collab_users (email, display_name, workspace_domain)
      VALUES (${user.email}, ${user.name}, ${user.email.split("@")[1]})
      ON CONFLICT (email) DO UPDATE SET display_name = EXCLUDED.display_name
    `;
  }));
  const legacyAccounts = [
    { oldEmail: "alex@ajaia.demo", newEmail: "anya@ajaia.demo" },
    { oldEmail: "sam@ajaia.demo", newEmail: "gautham@ajaia.demo" },
    { oldEmail: "jordan@ajaia.demo", newEmail: "srikanth@ajaia.demo" },
  ];
  const [legacyUsers] = await sql`
    SELECT
      EXISTS (SELECT 1 FROM collab_users WHERE email = ${legacyAccounts[0].oldEmail}) AS has_alex,
      EXISTS (SELECT 1 FROM collab_users WHERE email = ${legacyAccounts[1].oldEmail}) AS has_sam,
      EXISTS (SELECT 1 FROM collab_users WHERE email = ${legacyAccounts[2].oldEmail}) AS has_jordan
  `;
  const legacyPresent = [legacyUsers.has_alex, legacyUsers.has_sam, legacyUsers.has_jordan];
  for (const [index, { oldEmail, newEmail }] of legacyAccounts.entries()) {
    if (!legacyPresent[index]) continue;
    await sql`
      UPDATE documents
      SET
        owner_email = CASE WHEN owner_email = ${oldEmail} THEN ${newEmail} ELSE owner_email END,
        updated_by_email = CASE WHEN updated_by_email = ${oldEmail} THEN ${newEmail} ELSE updated_by_email END
      WHERE owner_email = ${oldEmail} OR updated_by_email = ${oldEmail}
    `;
    await sql`
      INSERT INTO document_shares (document_id, email, role, granted_at, notification_read_at)
      SELECT document_id, ${newEmail}, role, granted_at, notification_read_at
      FROM document_shares
      WHERE email = ${oldEmail}
      ON CONFLICT (document_id, email) DO UPDATE
      SET
        role = EXCLUDED.role,
        granted_at = EXCLUDED.granted_at,
        notification_read_at = EXCLUDED.notification_read_at
    `;
    await sql`DELETE FROM document_shares WHERE email = ${oldEmail}`;
    await sql`DELETE FROM collab_users WHERE email = ${oldEmail}`;
  }
  await sql`
    UPDATE documents
    SET updated_by_email = owner_email
    WHERE updated_by_email IS NULL
  `;
  await sql`
    INSERT INTO documents (id, title, content, owner_email, updated_by_email)
    VALUES (
      'demo-weekly-sync',
      'Weekly team sync',
      '<h1>Weekly team sync</h1><p>A calm place to get aligned, share context, and leave with clear next steps.</p><h2>Today’s priorities</h2><ul><li>Share one meaningful win from this week</li><li>Call out anything that needs a second pair of eyes</li><li>Leave with one clear owner for every next step</li></ul><p><strong>Working well</strong> is a team sport. Add a note below and we’ll pick it up together.</p>',
      'anya@ajaia.demo',
      'anya@ajaia.demo'
    )
    ON CONFLICT (id) DO NOTHING
  `;
  await sql`
    INSERT INTO documents (id, title, content, owner_email, updated_by_email)
    VALUES (
      'demo-project-brief',
      'Project brief — Northstar',
      '<h1>Northstar</h1><p>A small, focused space for the ideas that deserve our attention.</p><h2>Why this, why now</h2><p>Our team has more good ideas than time. Northstar helps us turn shared context into a clear next step.</p><h2>What success looks like</h2><ol><li>Every project has a single, readable source of truth.</li><li>People can contribute without chasing down the latest version.</li><li>It feels easier to work together than to work around each other.</li></ol><p><em>Keep it useful. Keep it human.</em></p>',
      'gautham@ajaia.demo',
      'gautham@ajaia.demo'
    )
    ON CONFLICT (id) DO NOTHING
  `;
  await sql`
    INSERT INTO document_shares (document_id, email, role)
    VALUES ('demo-project-brief', 'anya@ajaia.demo', 'editor')
    ON CONFLICT (document_id, email) DO NOTHING
  `;
}

export async function ensureWorkspaceUser(email: string, displayName: string, domain: string) {
  const sql = getSql();
  await sql`
    INSERT INTO collab_users (email, display_name, workspace_domain)
    VALUES (${email}, ${displayName}, ${domain})
    ON CONFLICT (email) DO UPDATE
    SET display_name = EXCLUDED.display_name,
        workspace_domain = EXCLUDED.workspace_domain
  `;
}
