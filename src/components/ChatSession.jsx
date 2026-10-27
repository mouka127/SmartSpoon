import { useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { MarkdownText } from "./MarkdownText.jsx";

const SUGGESTIONS = [
  "Krämig pasta till fyra, gärna med citron",
  "Snabb vardagsmiddag med kyckling",
  "Vegetariskt under 30 minuter, två personer",
  "Vad kan jag laga med potatis, ägg och fetaost?",
];

export function ChatSession({
  conversationId,
  initialMessages,
  grokReady,
  onShoppingChange,
  onConversationUpdated,
}) {
  const { getToken } = useAuth();
  const conversationRef = useRef(conversationId);
  const getTokenRef = useRef(getToken);
  conversationRef.current = conversationId;
  getTokenRef.current = getToken;

  const [transport] = useState(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        prepareSendMessagesRequest: async ({ id, messages, body, trigger, messageId }) => {
          const token = await getTokenRef.current();
          return {
            headers: { Authorization: `Bearer ${token ?? ""}` },
            body: {
              ...(body ?? {}),
              id,
              messages,
              trigger,
              messageId,
              conversationId: conversationRef.current,
            },
          };
        },
      }),
  );

  const { messages, sendMessage, status, error, stop } = useChat({
    id: conversationId,
    messages: initialMessages,
    transport,
    onFinish: () => onConversationUpdated?.(),
  });

  const [input, setInput] = useState("");
  const scroller = useRef(null);
  const stick = useRef(true);
  const announced = useRef(null);
  if (announced.current === null) {
    announced.current = new Set(toolIds(initialMessages));
  }

  useEffect(() => {
    const fresh = toolIds(messages).filter((id) => !announced.current.has(id));
    if (fresh.length === 0) return;
    fresh.forEach((id) => announced.current.add(id));
    onShoppingChange?.();
  }, [messages, onShoppingChange]);

  useEffect(() => {
    const el = scroller.current;
    if (!el || !stick.current) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, status]);

  async function submit(text) {
    const value = text.trim();
    if (!value || status === "submitted" || status === "streaming") return;
    setInput("");
    await sendMessage({ text: value });
  }

  const busy = status === "submitted" || status === "streaming";

  return (
    <section className="chat">
      <div
        className="transcript"
        ref={scroller}
        onScroll={(event) => {
          const el = event.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
      >
        {messages.length === 0 && (
          <div className="welcome">
            <p className="eyebrow">Nytt samtal</p>
            <h2>Vad vill du laga?</h2>
            <p>Berätta om smak, tid och hur många ni är. Jag kan lägga ingredienserna på inköpslistan när rätten är vald.</p>
            <div className="suggestions">
              {SUGGESTIONS.map((suggestion) => (
                <button key={suggestion} type="button" onClick={() => submit(suggestion)} disabled={!grokReady || busy}>
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => (
          <article key={message.id} className={message.role === "user" ? "bubble user" : "bubble assistant"}>
            {message.parts.map((part, index) => {
              if (part.type === "text") {
                return message.role === "user" ? (
                  <p key={index} className="user-text">{part.text}</p>
                ) : (
                  <MarkdownText key={index} text={part.text} />
                );
              }
              if (part.type === "tool-addShoppingItems" || part.type === "tool-removeShoppingItems") {
                return <ToolNote key={part.toolCallId} part={part} />;
              }
              return null;
            })}
          </article>
        ))}
        {busy && <p className="thinking">Tänker…</p>}
      </div>

      {!grokReady && (
        <p className="banner">
          Receptchatten behöver en xAI-nyckel. Lägg <code>XAI_API_KEY</code> i <code>.env</code> och starta om <code>npm run dev</code>. Inköpslistan fungerar ändå.
        </p>
      )}
      {error && <p className="form-error">{readableError(error)}</p>}

      <form
        className="composer"
        onSubmit={(event) => {
          event.preventDefault();
          submit(input);
        }}
      >
        <textarea
          value={input}
          aria-label="Meddelande till köket"
          placeholder="Beskriv vad du vill laga…"
          rows={2}
          disabled={!grokReady}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit(input);
            }
          }}
        />
        {busy ? (
          <button type="button" className="button ghost" onClick={() => stop()}>
            Stoppa
          </button>
        ) : (
          <button type="submit" className="button solid" disabled={!grokReady || !input.trim()}>
            Skicka
          </button>
        )}
      </form>
    </section>
  );
}

function ToolNote({ part }) {
  if (part.state !== "output-available") {
    return <p className="tool-note">Uppdaterar inköpslistan…</p>;
  }
  const output = part.output ?? {};
  if (part.type === "tool-addShoppingItems") {
    const names = [...(output.added ?? []), ...(output.updated ?? [])].map((item) => item.name);
    if (names.length === 0) return <p className="tool-note">Allt fanns redan på listan.</p>;
    return <p className="tool-note">Lade på listan: {names.join(", ")}</p>;
  }
  const removed = output.removed ?? [];
  if (removed.length === 0) return <p className="tool-note">Hittade inte de varorna på listan.</p>;
  return <p className="tool-note">Tog bort: {removed.join(", ")}</p>;
}

function toolIds(messages) {
  const ids = [];
  for (const message of messages ?? []) {
    for (const part of message.parts ?? []) {
      if (typeof part.type === "string" && part.type.startsWith("tool-") && part.state === "output-available") {
        ids.push(part.toolCallId);
      }
    }
  }
  return ids;
}

function readableError(error) {
  const raw = error?.message || "Något gick fel.";
  try {
    const parsed = JSON.parse(raw);
    if (parsed.error) return parsed.error;
  } catch {
    return raw;
  }
  return raw;
}
