import { useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/react";
import { apiFetch } from "../lib/api.js";
import { ChatSession } from "./ChatSession.jsx";
import { ShoppingPanel } from "./ShoppingPanel.jsx";

export function Kitchen() {
  const { getToken } = useAuth();
  const getTokenRef = useRef(getToken);
  getTokenRef.current = getToken;
  const activeIdRef = useRef(null);

  const [conversations, setConversations] = useState([]);
  const [active, setActive] = useState(null);
  const [grokReady, setGrokReady] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [listVersion, setListVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = await getTokenRef.current();
        const [list, status] = await Promise.all([
          apiFetch("/api/conversations", { token }),
          apiFetch("/api/status", { token }),
        ]);
        if (cancelled) return;
        setGrokReady(Boolean(status.grok));
        let next = list;
        if (next.length === 0) {
          const created = await apiFetch("/api/conversations", { token, method: "POST" });
          if (cancelled) return;
          next = [created];
        }
        setConversations(next);
        const wanted =
          activeIdRef.current && next.some((item) => item.id === activeIdRef.current)
            ? activeIdRef.current
            : next[0].id;
        if (activeIdRef.current === wanted) return;
        const full = await apiFetch(`/api/conversations/${wanted}`, { token });
        if (cancelled) return;
        activeIdRef.current = full.id;
        setActive(full);
      } catch (error) {
        if (!cancelled) setLoadError(error.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function refreshList() {
    const token = await getTokenRef.current();
    setConversations(await apiFetch("/api/conversations", { token }));
  }

  async function openConversation(id) {
    const token = await getTokenRef.current();
    const full = await apiFetch(`/api/conversations/${id}`, { token });
    activeIdRef.current = full.id;
    setActive(full);
  }

  async function createConversation() {
    const token = await getTokenRef.current();
    const created = await apiFetch("/api/conversations", { token, method: "POST" });
    setConversations((current) => [created, ...current]);
    activeIdRef.current = created.id;
    setActive(created);
  }

  async function removeConversation(id) {
    if (!window.confirm("Ta bort samtalet?")) return;
    const token = await getTokenRef.current();
    await apiFetch(`/api/conversations/${id}`, { token, method: "DELETE" });
    const remaining = conversations.filter((item) => item.id !== id);
    if (remaining.length === 0) {
      const created = await apiFetch("/api/conversations", { token, method: "POST" });
      setConversations([created]);
      activeIdRef.current = created.id;
      setActive(created);
      return;
    }
    setConversations(remaining);
    if (activeIdRef.current === id) {
      await openConversation(remaining[0].id);
    }
  }

  if (loadError) {
    return <p className="form-error page-error">{loadError}</p>;
  }

  if (!active) {
    return (
      <div className="pending">
        <p>Öppnar köket…</p>
      </div>
    );
  }

  return (
    <div className="kitchen">
      <aside className="conversations">
        <button type="button" className="button solid wide" onClick={createConversation}>
          Nytt samtal
        </button>
        <ul>
          {conversations.map((conversation) => (
            <li key={conversation.id}>
              <button
                type="button"
                className={conversation.id === active.id ? "conversation active" : "conversation"}
                onClick={() => openConversation(conversation.id)}
              >
                {conversation.title}
              </button>
              <button
                type="button"
                className="icon-button"
                aria-label={`Ta bort ${conversation.title}`}
                onClick={() => removeConversation(conversation.id)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <ChatSession
        key={active.id}
        conversationId={active.id}
        initialMessages={active.messages}
        grokReady={grokReady}
        onShoppingChange={() => setListVersion((version) => version + 1)}
        onConversationUpdated={refreshList}
      />

      <ShoppingPanel refreshToken={listVersion} variant="panel" />
    </div>
  );
}
