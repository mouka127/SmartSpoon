import { prisma } from "./prisma.js";

const DEFAULT_TITLE = "Nytt samtal";

function clean(value, max) {
  return String(value ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function normalizeName(name) {
  return clean(name, 120).toLocaleLowerCase("sv-SE");
}

function toItem(row) {
  return {
    id: row.id,
    name: row.name,
    amount: row.amount,
    note: row.note,
    checked: row.checked,
    createdAt: row.createdAt.getTime(),
  };
}

function toSummary(row) {
  return {
    id: row.id,
    title: row.title,
    updatedAt: row.updatedAt.getTime(),
  };
}

function asMessages(value) {
  return Array.isArray(value) ? value : [];
}

export async function listShopping(userId) {
  const rows = await prisma.shoppingItem.findMany({
    where: { userId },
    orderBy: [{ checked: "asc" }, { createdAt: "asc" }],
  });
  return rows.map(toItem);
}

export async function addShoppingItem(userId, input) {
  const name = clean(input.name, 120);
  if (!name) throw new Error("Skriv vad som ska handlas.");
  const row = await prisma.shoppingItem.create({
    data: {
      userId,
      name,
      amount: clean(input.amount, 40),
      note: clean(input.note, 200),
    },
  });
  return toItem(row);
}

export async function addShoppingItems(userId, items) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.shoppingItem.findMany({
      where: { userId, checked: false },
    });
    const unchecked = new Map(existing.map((item) => [normalizeName(item.name), item]));
    const added = [];
    const updated = [];
    const skipped = [];

    for (const raw of items.slice(0, 40)) {
      const name = clean(raw?.name, 120);
      const amount = clean(raw?.amount, 40);
      const note = clean(raw?.note, 200);
      if (!name) continue;
      const key = normalizeName(name);
      const current = unchecked.get(key);
      if (current) {
        const sameAmount = current.amount === amount;
        const sameNote = !note || current.note === note;
        if (sameAmount && sameNote) {
          skipped.push(name);
          continue;
        }
        const nextAmount = amount || current.amount;
        const nextNote = note || current.note;
        await tx.shoppingItem.update({
          where: { id: current.id },
          data: { amount: nextAmount, note: nextNote },
        });
        current.amount = nextAmount;
        current.note = nextNote;
        updated.push({ name: current.name, amount: nextAmount });
        continue;
      }
      const created = await tx.shoppingItem.create({
        data: { userId, name, amount, note },
      });
      unchecked.set(key, created);
      added.push({ name: created.name, amount: created.amount });
    }

    return { added, updated, skipped };
  });
}

export async function removeShoppingByNames(userId, names) {
  const items = await listShopping(userId);
  const wanted = new Set(names.map((name) => normalizeName(name)).filter(Boolean));
  const removed = [];
  const ids = [];
  for (const item of items) {
    const key = normalizeName(item.name);
    if (!wanted.has(key)) continue;
    ids.push(item.id);
    removed.push(item.name);
    wanted.delete(key);
  }
  if (ids.length > 0) {
    await prisma.shoppingItem.deleteMany({
      where: { userId, id: { in: ids } },
    });
  }
  return {
    removed,
    missing: names.filter((name) => wanted.has(normalizeName(name))),
  };
}

export async function updateShoppingItem(userId, id, patch) {
  const current = await prisma.shoppingItem.findFirst({ where: { id, userId } });
  if (!current) return null;
  const name = patch.name === undefined ? current.name : clean(patch.name, 120);
  if (!name) throw new Error("Varan behöver ett namn.");
  const row = await prisma.shoppingItem.update({
    where: { id },
    data: {
      name,
      amount: patch.amount === undefined ? current.amount : clean(patch.amount, 40),
      note: patch.note === undefined ? current.note : clean(patch.note, 200),
      checked: patch.checked === undefined ? current.checked : Boolean(patch.checked),
    },
  });
  return toItem(row);
}

export async function removeShoppingItem(userId, id) {
  const result = await prisma.shoppingItem.deleteMany({ where: { id, userId } });
  return result.count > 0;
}

export async function clearCheckedShopping(userId) {
  const result = await prisma.shoppingItem.deleteMany({
    where: { userId, checked: true },
  });
  return result.count;
}

function textFromMessage(message) {
  if (!Array.isArray(message?.parts)) return "";
  return message.parts
    .filter((part) => part.type === "text" && typeof part.text === "string")
    .map((part) => part.text)
    .join(" ")
    .trim();
}

function titleFromMessages(messages) {
  for (const message of messages) {
    if (message.role !== "user") continue;
    const text = textFromMessage(message).replace(/\s+/g, " ");
    if (!text) continue;
    return text.length > 48 ? `${text.slice(0, 48).trimEnd()}…` : text;
  }
  return null;
}

export async function listConversations(userId) {
  const rows = await prisma.conversation.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, updatedAt: true },
  });
  return rows.map(toSummary);
}

export async function createConversation(userId) {
  const row = await prisma.conversation.create({
    data: { userId, title: DEFAULT_TITLE, messages: [] },
  });
  return { ...toSummary(row), messages: [] };
}

export async function getConversation(userId, id) {
  const row = await prisma.conversation.findFirst({ where: { id, userId } });
  if (!row) return null;
  return { ...toSummary(row), messages: asMessages(row.messages) };
}

export async function saveConversationMessages(userId, id, messages) {
  const current = await prisma.conversation.findFirst({
    where: { id, userId },
    select: { title: true },
  });
  if (!current) return false;
  const nextTitle =
    current.title === DEFAULT_TITLE ? titleFromMessages(messages) || current.title : current.title;
  await prisma.conversation.update({
    where: { id },
    data: { messages, title: nextTitle },
  });
  return true;
}

export async function deleteConversation(userId, id) {
  const result = await prisma.conversation.deleteMany({ where: { id, userId } });
  return result.count > 0;
}
