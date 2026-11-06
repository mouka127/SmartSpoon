import {
  convertToModelMessages,
  isStepCount,
  pipeUIMessageStreamToResponse,
  streamText,
  tool,
} from "ai";
import { xai } from "@ai-sdk/xai";
import { z } from "zod";
import {
  addShoppingItems,
  getConversation,
  listShopping,
  removeShoppingByNames,
} from "./store.js";

function safeError(error) {
  const message = error instanceof Error ? error.message : "okänt fel";
  return message.replace(/xai-[A-Za-z0-9_-]+/gi, "[nyckel]");
}

function shoppingPrompt(items) {
  if (items.length === 0) return "Inköpslistan är tom.";
  return items
    .map((item) => {
      const amount = item.amount ? ` (${item.amount})` : "";
      const state = item.checked ? "avbockad" : "kvar";
      return `- ${item.name}${amount} [${state}]`;
    })
    .join("\n");
}

const addSchema = z.object({
  items: z
    .array(
      z.object({
        name: z.string().describe("Varans namn, till exempel spaghetti"),
        amount: z.string().describe("Mängd på svenska, till exempel 400 g, 2 st eller 1 dl"),
        note: z.string().optional().describe("Kort anmärkning, till exempel ekologisk"),
      }),
    )
    .min(1)
    .max(40),
});

const removeSchema = z.object({
  names: z.array(z.string()).min(1).max(40).describe("Namn på varor som ska tas bort"),
});

export async function handleChat(req, res, userId) {
  if (!process.env.XAI_API_KEY) {
    res
      .status(503)
      .type("text/plain")
      .send("Lägg in XAI_API_KEY i .env och starta om servern. Inköpslistan fungerar ändå.");
    return;
  }

  const { messages, conversationId } = req.body ?? {};
  if (!conversationId || typeof conversationId !== "string") {
    res.status(400).json({ error: "Samtalet saknas." });
    return;
  }
  if (!Array.isArray(messages)) {
    res.status(400).json({ error: "Meddelandena saknas." });
    return;
  }
  if (!(await getConversation(userId, conversationId))) {
    res.status(404).json({ error: "Samtalet finns inte." });
    return;
  }

  const list = await listShopping(userId);
  const tools = {
    addShoppingItems: tool({
      description:
        "Lägg ingredienser på användarens inköpslista. Använd när användaren ber om inköp eller har bestämt en rätt och vill handla till den. Hoppa över sådant som redan står som kvar på listan.",
      inputSchema: addSchema,
      execute: async ({ items }) => addShoppingItems(userId, items),
    }),
    removeShoppingItems: tool({
      description: "Ta bort varor från användarens inköpslista när användaren ber om det.",
      inputSchema: removeSchema,
      execute: async ({ names }) => removeShoppingByNames(userId, names),
    }),
  };

  const result = streamText({
    model: xai.responses("grok-4.7"),
    system: `Du är Cooksphere, en praktisk köksassistent. Hjälp användaren att välja, anpassa och förklara recept. Svara på samma språk som användaren, normalt svenska.

När användaren beskriver vad de vill laga:
- Föreslå en konkret rätt, eller ställ en kort följdfråga om något viktigt saknas, till exempel antal personer, tid eller allergier.
- Ge recept med ingredienser och mängder, steg, tid och portioner.
- Var konkret. Säg till om en basvara troligen redan finns hemma.

Inköpslista:
- Anropa addShoppingItems när användaren ber dig lägga upp inköp, eller när de har bestämt en rätt och vill handla till den.
- Lägg inte salt, peppar, olja eller vatten om användaren inte ber om dem.
- amount ska vara en kort mängd, till exempel "400 g", "2 st" eller "1 dl".
- Anropa removeShoppingItems när användaren vill ta bort varor.
- Påstå aldrig att något lagts till eller tagits bort om verktyget inte har kört.

Nuvarande inköpslista:
${shoppingPrompt(list)}`,
    messages: await convertToModelMessages(messages.slice(-30)),
    tools,
    stopWhen: isStepCount(4),
    providerOptions: {
      xai: { reasoningEffort: "low" },
    },
  });

  const stream = result.toUIMessageStream({
    originalMessages: messages,
    sendReasoning: false,
    onError(error) {
      console.error(safeError(error));
      const message = safeError(error);
      if (/api key|unauthorized|401|invalid/i.test(message)) {
        return "Grok nekade nyckeln. Kontrollera XAI_API_KEY i .env.";
      }
      return "Grok svarade inte just nu. Försök igen om en stund.";
    },
    onEnd: async ({ messages: all, isAborted }) => {
      if (isAborted) return;
      try {
        const { saveConversationMessages } = await import("./store.js");
        await saveConversationMessages(userId, conversationId, all);
      } catch (error) {
        console.error(safeError(error));
      }
    },
  });

  await pipeUIMessageStreamToResponse({ response: res, stream });
}
