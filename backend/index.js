import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import swaggerUi from "swagger-ui-express";
import { clerkMiddleware } from "@clerk/express";
import { openApi } from "./openapi.js";
import { requireUser } from "./auth.js";
import { handleChat } from "./chat.js";
import {
  addShoppingItem,
  clearCheckedShopping,
  createConversation,
  deleteConversation,
  getConversation,
  listConversations,
  listShopping,
  removeShoppingItem,
  updateShoppingItem,
} from "./store.js";

const app = express();
const port = Number(process.env.PORT) || 3001;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(clerkMiddleware());
app.use(express.json({ limit: "1mb" }));

app.get("/api/openapi.json", (req, res) => {
  res.json(openApi);
});
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApi, { customSiteTitle: "Cooksphere API" }));

function asyncRoute(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

app.get(
  "/api/status",
  asyncRoute(async (req, res) => {
    const userId = requireUser(req, res);
    if (!userId) return;
    res.json({ grok: Boolean(process.env.XAI_API_KEY) });
  }),
);

app.get(
  "/api/shopping",
  asyncRoute(async (req, res) => {
    const userId = requireUser(req, res);
    if (!userId) return;
    res.json(await listShopping(userId));
  }),
);

app.post(
  "/api/shopping",
  asyncRoute(async (req, res) => {
    const userId = requireUser(req, res);
    if (!userId) return;
    try {
      res.status(201).json(await addShoppingItem(userId, req.body ?? {}));
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }),
);

app.post(
  "/api/shopping/clear-checked",
  asyncRoute(async (req, res) => {
    const userId = requireUser(req, res);
    if (!userId) return;
    res.json({ removed: await clearCheckedShopping(userId) });
  }),
);

app.patch(
  "/api/shopping/:id",
  asyncRoute(async (req, res) => {
    const userId = requireUser(req, res);
    if (!userId) return;
    try {
      const item = await updateShoppingItem(userId, req.params.id, req.body ?? {});
      if (!item) {
        res.status(404).json({ error: "Varan finns inte." });
        return;
      }
      res.json(item);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }),
);

app.delete(
  "/api/shopping/:id",
  asyncRoute(async (req, res) => {
    const userId = requireUser(req, res);
    if (!userId) return;
    if (!(await removeShoppingItem(userId, req.params.id))) {
      res.status(404).json({ error: "Varan finns inte." });
      return;
    }
    res.status(204).end();
  }),
);

app.get(
  "/api/conversations",
  asyncRoute(async (req, res) => {
    const userId = requireUser(req, res);
    if (!userId) return;
    res.json(await listConversations(userId));
  }),
);

app.post(
  "/api/conversations",
  asyncRoute(async (req, res) => {
    const userId = requireUser(req, res);
    if (!userId) return;
    res.status(201).json(await createConversation(userId));
  }),
);

app.get(
  "/api/conversations/:id",
  asyncRoute(async (req, res) => {
    const userId = requireUser(req, res);
    if (!userId) return;
    const conversation = await getConversation(userId, req.params.id);
    if (!conversation) {
      res.status(404).json({ error: "Samtalet finns inte." });
      return;
    }
    res.json(conversation);
  }),
);

app.delete(
  "/api/conversations/:id",
  asyncRoute(async (req, res) => {
    const userId = requireUser(req, res);
    if (!userId) return;
    if (!(await deleteConversation(userId, req.params.id))) {
      res.status(404).json({ error: "Samtalet finns inte." });
      return;
    }
    res.status(204).end();
  }),
);

app.post(
  "/api/chat",
  asyncRoute(async (req, res) => {
    const userId = requireUser(req, res);
    if (!userId) return;
    await handleChat(req, res, userId);
  }),
);

if (process.env.NODE_ENV !== "production") {
  app.get("/", (req, res) => {
    res.redirect("/api/docs");
  });
}

if (process.env.NODE_ENV === "production") {
  const dist = path.join(__dirname, "../frontend/dist");
  app.use(express.static(dist));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api")) return next();
    res.sendFile(path.join(dist, "index.html"));
  });
}

app.use((error, req, res, next) => {
  console.error(error instanceof Error ? error.message : "serverfel");
  if (res.headersSent) {
    next(error);
    return;
  }
  res.status(500).json({ error: "Något gick fel." });
});

app.listen(port, () => {
  console.log(`Cooksphere API på http://localhost:${port}`);
});
