import { Database } from "bun:sqlite";
import { cloneSeed, SEED, type StoreLike } from "../lib/stagetrack";

const DB_PATH = process.env.STAGETRACK_DB_PATH || "stagetrack.sqlite";

type StoreDbState = {
  db: Database;
  readStateStmt: ReturnType<Database["query"]>;
  writeStateStmt: ReturnType<Database["query"]>;
};

const globalState = globalThis as typeof globalThis & { __stagetrackStoreDb?: StoreDbState };

function createState(): StoreDbState {
  const db = new Database(DB_PATH, { create: true, strict: true });
  db.run("PRAGMA journal_mode = WAL;");
  db.run(`
    CREATE TABLE IF NOT EXISTS app_state (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  return {
    db,
    readStateStmt: db.query("SELECT data FROM app_state WHERE id = 1"),
    writeStateStmt: db.query(`
      INSERT INTO app_state (id, data, updated_at)
      VALUES (1, ?1, ?2)
      ON CONFLICT(id) DO UPDATE SET
        data = excluded.data,
        updated_at = excluded.updated_at
    `),
  };
}

const state = globalState.__stagetrackStoreDb || (globalState.__stagetrackStoreDb = createState());

function asStore(value: unknown): StoreLike {
  if (!value || typeof value !== "object") return cloneSeed(SEED);
  return value as StoreLike;
}

export function ensureStore(): StoreLike {
  const row = state.readStateStmt.get() as { data?: string } | undefined;
  if (!row?.data) {
    const seed = cloneSeed(SEED);
    writeStore(seed);
    return seed;
  }

  try {
    return asStore(JSON.parse(row.data));
  } catch {
    const seed = cloneSeed(SEED);
    writeStore(seed);
    return seed;
  }
}

export function writeStore(store: StoreLike): StoreLike {
  state.writeStateStmt.run(JSON.stringify(store), new Date().toISOString());
  return store;
}

export function resetStore(): StoreLike {
  const seed = cloneSeed(SEED);
  writeStore(seed);
  return seed;
}

export function closeStore() {
  try {
    state.db.run("PRAGMA wal_checkpoint(TRUNCATE);");
  } catch {
    // Ignore checkpoint errors during shutdown.
  }
  state.db.close(false);
}
