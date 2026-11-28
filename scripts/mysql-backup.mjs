import nextEnv from "@next/env";
import Database from "better-sqlite3";
import mysql from "mysql2/promise";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

nextEnv.loadEnvConfig(process.cwd());
const [action, output] = process.argv.slice(2);
const url = process.env.MYSQL_BACKUP_URL;
if (!url || (action !== "save" && (action !== "restore" || !output))) {
  console.error("Set MYSQL_BACKUP_URL, then run npm run db:backup or npm run db:restore-backup -- <new-sqlite-file>.");
  process.exit(1);
}

const digest = (buffer) => createHash("sha256").update(buffer).digest("hex");
const mysqlDb = await mysql.createConnection(url);
try {
  if (action === "save") {
    const directory = await mkdtemp(path.join(os.tmpdir(), "velvet-vault-backup-"));
    try {
      const sqlite = new Database(path.resolve(process.env.SQLITE_PATH || "data/velvet-vault.sqlite"), {
        readonly: true, fileMustExist: true,
      });
      const snapshot = path.join(directory, "snapshot.sqlite");
      try {
        if (!sqlite.prepare("SELECT 1 FROM sqlite_schema WHERE name = 'videos' AND type = 'table'").get()) {
          throw new Error("Source is missing the Velvet Vault schema.");
        }
        await sqlite.backup(snapshot);
      } finally {
        sqlite.close();
      }
      const payload = await readFile(snapshot);
      await mysqlDb.execute(`CREATE TABLE IF NOT EXISTS velvet_vault_backups (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        sha256 CHAR(64) NOT NULL,
        sqlite_file LONGBLOB NOT NULL
      ) ENGINE=InnoDB`);
      const [result] = await mysqlDb.execute(
        "INSERT INTO velvet_vault_backups (sha256, sqlite_file) VALUES (?, ?)",
        [digest(payload), payload],
      );
      console.log(`Saved MySQL backup ${result.insertId} (${payload.length} bytes).`);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  } else {
    const [rows] = await mysqlDb.execute(
      "SELECT id, sha256, sqlite_file FROM velvet_vault_backups ORDER BY id DESC LIMIT 1",
    );
    const snapshot = rows[0];
    if (!snapshot || digest(snapshot.sqlite_file) !== snapshot.sha256) {
      throw new Error("Latest MySQL backup is missing or failed checksum verification.");
    }
    await writeFile(path.resolve(output), snapshot.sqlite_file, { flag: "wx", mode: 0o600 });
    console.log(`Restored MySQL backup ${snapshot.id} to ${output}.`);
  }
} finally {
  await mysqlDb.end();
}
