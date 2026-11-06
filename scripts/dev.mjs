import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import { setTimeout as delay } from "node:timers/promises";

const execFileAsync = promisify(execFile);

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("Saknar DATABASE_URL i .env.");
  process.exit(1);
}

const url = new URL(databaseUrl);
const host = url.hostname || "localhost";
const port = url.port || "5432";
const database = decodeURIComponent(url.pathname.replace(/^\//, ""));
const pgEnv = {
  ...process.env,
  PGHOST: host,
  PGPORT: port,
  PGDATABASE: database,
};
if (url.username) pgEnv.PGUSER = decodeURIComponent(url.username);
if (url.password) pgEnv.PGPASSWORD = decodeURIComponent(url.password);

async function postgresAcceptsConnections() {
  try {
    await execFileAsync("pg_isready", ["-h", host, "-p", port, "-q"], {
      env: pgEnv,
      encoding: "utf8",
    });
    return true;
  } catch {
    return false;
  }
}

async function tryStart(command, args) {
  try {
    await execFileAsync(command, args, { env: process.env, encoding: "utf8" });
    return true;
  } catch {
    return false;
  }
}

async function waitForPostgres() {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    if (await postgresAcceptsConnections()) return;
    await delay(500);
  }
  console.error(`PostgreSQL svarar inte på ${host}:${port}.`);
  process.exit(1);
}

async function ensurePostgres() {
  if (await postgresAcceptsConnections()) {
    console.log("PostgreSQL är igång.");
    return;
  }

  console.log("Startar PostgreSQL…");
  const started =
    (await tryStart("brew", ["services", "start", "postgresql@15"])) ||
    (await tryStart("docker", ["start", "cooksphere-db"]));

  if (!started) {
    console.error("Kunde inte starta PostgreSQL med Homebrew eller Docker.");
    process.exit(1);
  }

  await waitForPostgres();
  console.log("PostgreSQL är igång.");
}

async function databaseExists() {
  try {
    await execFileAsync("psql", ["-c", "SELECT 1"], { env: pgEnv, encoding: "utf8" });
    return true;
  } catch (error) {
    const output = `${error.stderr ?? ""}\n${error.stdout ?? ""}`;
    if (output.includes("does not exist") || output.includes("finns inte")) return false;
    console.error("Kunde inte ansluta till databasen.");
    process.exit(1);
  }
}

async function ensureDatabase() {
  if (await databaseExists()) return;
  console.log(`Skapar databasen ${database}…`);
  await execFileAsync("createdb", [database], { env: pgEnv, encoding: "utf8" });
}

function run(command, args) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { stdio: "inherit", env: process.env });
    child.on("exit", (code) => resolve(code ?? 1));
  });
}

await ensurePostgres();
await ensureDatabase();

const migrated = await run("npx", ["prisma", "migrate", "deploy", "--config", "backend/prisma7.config.ts"]);
if (migrated !== 0) process.exit(migrated);

console.log("Startar gränssnitt på http://localhost:5173 och API på http://localhost:3001");
const devServer = spawn(
  "npx",
  [
    "concurrently",
    "--kill-others",
    "--success",
    "command-web",
    "-n",
    "web,api",
    "-c",
    "green,blue",
    "vite --config frontend/vite.config.js",
    "node --env-file=.env backend/index.js",
  ],
  { stdio: "inherit", env: process.env },
);

devServer.on("exit", (code) => process.exit(code ?? 0));
