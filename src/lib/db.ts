import { neon, neonConfig } from '@neondatabase/serverless';

// Local development: point the Neon HTTP driver at a local proxy
// (see docker setup in CLAUDE.md). Never set in production.
if (process.env.NEON_LOCAL_PROXY) {
  neonConfig.fetchEndpoint = (host) => `http://${host}:4444/sql`;
}

export const sql = neon(process.env.POSTGRES_URL || process.env.DATABASE_URL!);

/**
 * Schema migrations. Each entry runs once, in order, and is recorded in
 * schema_version. Only ever append: never edit or reorder past entries.
 * Every migration must be additive so older deployments keep working.
 */
const migrations: string[][] = [
  // 1 — original schema (already present on production)
  [
    `CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      cover_image TEXT,
      sort_order INT DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS photos (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      src TEXT NOT NULL,
      caption TEXT,
      description TEXT,
      sort_order INT DEFAULT 0
    )`,
  ],
  // 2 — editorial redesign: regions, themes, featured photos, dimensions, stories
  [
    `ALTER TABLE categories ADD COLUMN IF NOT EXISTS parent_id TEXT REFERENCES categories(id) ON DELETE SET NULL`,
    `ALTER TABLE categories ADD COLUMN IF NOT EXISTS subtitle TEXT`,
    `ALTER TABLE categories ADD COLUMN IF NOT EXISTS description TEXT`,
    `ALTER TABLE photos ADD COLUMN IF NOT EXISTS width INT`,
    `ALTER TABLE photos ADD COLUMN IF NOT EXISTS height INT`,
    `ALTER TABLE photos ADD COLUMN IF NOT EXISTS themes TEXT[] NOT NULL DEFAULT '{}'`,
    `ALTER TABLE photos ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT false`,
    `ALTER TABLE photos ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now()`,
    `CREATE TABLE IF NOT EXISTS stories (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      dek TEXT,
      destination_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
      cover_image TEXT,
      cover_width INT,
      cover_height INT,
      blocks JSONB NOT NULL DEFAULT '[]'::jsonb,
      published BOOLEAN NOT NULL DEFAULT false,
      published_at DATE,
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`,
  ],
  // v3: camera details read from the photo file. NULL = not read yet, {} = file had none.
  [`ALTER TABLE photos ADD COLUMN IF NOT EXISTS exif JSONB`],
];

let ready: Promise<void> | null = null;

const MIGRATION_LOCK = 724_310_001; // arbitrary, app-specific advisory lock id

async function migrate() {
  // Several build workers or cold starts can get here at once. The single-row
  // table plus a transaction-scoped advisory lock serializes them, and every
  // statement is idempotent, so a migration that runs twice is harmless.
  try {
    await sql`CREATE TABLE IF NOT EXISTS schema_version (id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1), version INT NOT NULL)`;
  } catch {
    // Lost a race to create the table; it exists now.
  }
  await sql`INSERT INTO schema_version (id, version) VALUES (1, 0) ON CONFLICT (id) DO NOTHING`;
  const rows = await sql`SELECT version FROM schema_version WHERE id = 1`;
  let current = rows[0].version as number;

  while (current < migrations.length) {
    const statements = migrations[current];
    const next = current + 1;
    await sql.transaction([
      sql`SELECT pg_advisory_xact_lock(${MIGRATION_LOCK})`,
      ...statements.map((s) => sql.query(s)),
      sql`UPDATE schema_version SET version = GREATEST(version, ${next}) WHERE id = 1`,
    ]);
    current = next;
  }
}

export function initDb(): Promise<void> {
  if (!ready) {
    ready = migrate().catch((err) => {
      ready = null; // allow a retry on the next request
      throw err;
    });
  }
  return ready;
}
