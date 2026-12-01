"use strict";

const { DatabaseSync } = require("node:sqlite");
const path = require("node:path");

const SCHEMA_VERSION = "1.1";

const ROUTES = [
  ["openrouter", "particle-ai/particle-1:free", "particle"],
  ["openrouter", "recursive/flint-v1.0:free", "flint"],
  ["openrouter", "nvidia/nemotron-3.5-lightning:free", "router"],
  ["openrouter", "nvidia/nemotron-3.5-super-v1:free", "router"],
  ["nvidia", "nvidia/nemotron-3.5-lightning-30b-a3b", "nemotron"],
  ["oc", "big-pickle", "pickle"],
  ["opencode", "big-pickle", "pickle"],
  ["gemini", "gemini-3.5-flash-lite", "gemini"]
];

function normalizeRoute(provider, model) {
  const match = ROUTES.find(([p, m]) =>
    provider === p &&
    (model === m || model === `${p}/${m}`)
  );

  if (!match) {
    return {
      provider: "unknown",
      model: "Unmapped model",
      station: "unknown"
    };
  }

  return {
    provider: match[0],
    model: match[1],
    station: match[2]
  };
}

function normalizeStatus(value) {
  const status = String(value ?? "").toLowerCase();

  if (["success", "succeeded", "completed", "ok", "200"].includes(status))
    return "success";

  if (["error", "failed", "failure"].includes(status))
    return "error";

  if (["429", "rate_limited", "rate_limit"].includes(status))
    return "rate_limited";

  if (/^[45]\d{2}$/.test(status))
    return "error";

  return "unknown";
}

function number(value, integer = false) {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    (integer && !Number.isSafeInteger(value))
  ) {
    return null;
  }

  return value;
}

function timestamp(value) {
  if (typeof value !== "string") return null;

  const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

  if (!iso.test(value)) return null;

  const time = Date.parse(value);

  return Number.isFinite(time)
    ? new Date(time).toISOString()
    : null;
}

function normalize(row) {
  return {
    id: row.id,
    timestamp_utc: timestamp(row.timestamp),
    ...normalizeRoute(row.provider, row.model),
    status: normalizeStatus(row.status),
    input_tokens: number(row.promptTokens, true),
    output_tokens: number(row.completionTokens, true),
    reported_cost: number(row.cost),
    source: "9router_usage_history",
    evidence_kind: "observed"
  };
}

let db;

try {
  if (process.platform !== "win32") {
    throw new Error("Windows runtime required");
  }

  const rawCursor = process.argv[2];
  const cursor = rawCursor === undefined
    ? null
    : Number(rawCursor);

  if (
    cursor !== null &&
    (!Number.isSafeInteger(cursor) || cursor < 0)
  ) {
    throw new Error("Invalid cursor");
  }

  const dbPath = path.join(
    process.env.APPDATA,
    "9router",
    "db",
    "data.sqlite"
  );

  db = new DatabaseSync(dbPath, {
    readOnly: true
  });

  db.exec("PRAGMA query_only=ON");
  db.exec("PRAGMA busy_timeout=2000");

  const columns = `
    id,
    timestamp,
    provider,
    model,
    promptTokens,
    completionTokens,
    cost,
    status
  `;

  const rows = cursor === null
    ? db.prepare(`
        SELECT ${columns}
        FROM usageHistory
        ORDER BY id DESC
        LIMIT 20
      `).all().reverse()
    : db.prepare(`
        SELECT ${columns}
        FROM usageHistory
        WHERE id >= ?
        ORDER BY id ASC
        LIMIT 100
      `).all(cursor);

  if (rows.some(row =>
    !Number.isSafeInteger(row.id) || row.id < 1
  )) {
    throw new Error("Invalid record identifier");
  }

  const events = rows.map(normalize);

  const result = {
    schema_version: SCHEMA_VERSION,
    source: "9router_usage_history",
    status: "available",
    fetched_at: new Date().toISOString(),
    count: events.length,
    next_cursor: events.length
      ? events[events.length - 1].id
      : cursor,
    events
  };

  console.log(JSON.stringify(result));

} catch {
  console.log(JSON.stringify({
    schema_version: SCHEMA_VERSION,
    status: "unavailable",
    error: "Read-only bridge inspection failed"
  }));

  process.exitCode = 1;

} finally {
  if (db) db.close();
}
