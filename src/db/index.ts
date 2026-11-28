import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { mkdirSync } from "node:fs";
import path from "node:path";

const globalForDb = globalThis as typeof globalThis & {
  velvetVaultDb?: ReturnType<typeof openDatabase>;
};

function openDatabase() {
  const filename = path.resolve(process.env.SQLITE_PATH || "data/velvet-vault.sqlite");
  mkdirSync(path.dirname(filename), { recursive: true });
  const sqlite = new Database(filename, { timeout: 10000 });
  try {
    sqlite.pragma("foreign_keys = ON");
    const migrations = readMigrationFiles({ migrationsFolder: path.join(process.cwd(), "drizzle") });

    sqlite.transaction(() => {
      sqlite.exec(`CREATE TABLE IF NOT EXISTS __drizzle_migrations (
        id INTEGER PRIMARY KEY,
        hash TEXT NOT NULL,
        created_at NUMERIC NOT NULL
      )`);
      const applied = sqlite.prepare("SELECT hash, created_at FROM __drizzle_migrations")
        .all() as { hash: string; created_at: number }[];
      const recorded = new Map(applied.map(({ created_at, hash }) => [created_at, hash]));
      const record = sqlite.prepare("INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)");
      for (const migration of migrations) {
        const hash = recorded.get(migration.folderMillis);
        if (hash !== undefined) {
          if (hash !== migration.hash) throw new Error("An applied SQLite migration was modified.");
          continue;
        }
        for (const statement of migration.sql) sqlite.exec(statement);
        record.run(migration.hash, migration.folderMillis);
      }
    }).immediate();
    return drizzle(sqlite);
  } catch (error) {
    sqlite.close();
    throw error;
  }
}

// Next.js loads route modules during the build. Open SQLite on the first query.
export const db = new Proxy({} as ReturnType<typeof openDatabase>, {
  get(_target, key) {
    const database = globalForDb.velvetVaultDb ??= openDatabase();
    const member = Reflect.get(database, key);
    return typeof member === "function" ? member.bind(database) : member;
  },
});

