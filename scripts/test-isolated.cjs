// Run regressions in scratch SQLite, without inheriting hosted database settings.
const { spawnSync } = require("node:child_process");
const env = { ...process.env, DATABASE_URL: "", NODE_ENV: "test" };
delete env.VERCEL;
delete env.SQLITE_PATH;
delete env.ADMIN_PASSWORD;
const result = spawnSync(process.execPath, [process.env.npm_execpath, "test"], { env, stdio: "inherit" });
if (result.error) throw result.error;
process.exit(result.status ?? 1);
