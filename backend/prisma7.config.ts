import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "prisma/config";

const backendDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(backendDir, "../.env") });

export default defineConfig({
  schema: path.join(backendDir, "prisma/schema.prisma"),
  migrations: {
    path: path.join(backendDir, "prisma/migrations"),
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
