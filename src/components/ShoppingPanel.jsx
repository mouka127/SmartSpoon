import { useEffect, useState } from "react";
import { useAuth } from "@clerk/react";
import { apiFetch } from "../lib/api.js";

export function ShoppingPanel({ refreshToken = 0, variant = "page" }) {
  const { getToken } = useAuth();
  const [items, setItems] = useState([]);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = await getToken();
        const data = await apiFetch("/api/shopping", { token });
        if (!cancelled) setItems(data);
      } catch (loadError) {
        if (!cancelled) setError(loadError.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [getToken, refreshToken]);

  async function addItem(event) {
    event.preventDefault();
    const nextName = name.trim();
    if (!nextName) return;
    setPending(true);
    setError("");
    try {
      const token = await getToken();
      const created = await apiFetch("/api/shopping", {
        token,
        method: "POST",
        body: { name: nextName, amount },
      });
      setItems((current) => [...current.filter((item) => item.checked), created, ...current.filter((item) => !item.checked)].sort(sortItems));
      setName("");
      setAmount("");
    } catch (addError) {
      setError(addError.message);
    } finally {
      setPending(false);
    }
  }

  async function toggle(item) {
    const token = await getToken();
    const updated = await apiFetch(`/api/shopping/${item.id}`, {
      token,
      method: "PATCH",
      body: { checked: !item.checked },
    });
    setItems((current) => current.map((entry) => (entry.id === updated.id ? updated : entry)).sort(sortItems));
  }

  async function remove(item) {
    const token = await getToken();
    await apiFetch(`/api/shopping/${item.id}`, { token, method: "DELETE" });
    setItems((current) => current.filter((entry) => entry.id !== item.id));
  }

  async function clearChecked() {
    const token = await getToken();
    await apiFetch("/api/shopping/clear-checked", { token, method: "POST" });
    setItems((current) => current.filter((item) => !item.checked));
  }

  const remaining = items.filter((item) => !item.checked).length;
  const checked = items.length - remaining;

  return (
    <section className={variant === "panel" ? "shopping panel" : "shopping page-list"}>
      <header className="shopping-head">
        <div>
          <p className="eyebrow">Inköp</p>
          <h2>{remaining === 0 ? "Inget kvar att handla" : `${remaining} kvar att handla`}</h2>
        </div>
        {checked > 0 && (
          <button type="button" className="text-button" onClick={clearChecked}>
            Rensa avbockade
          </button>
        )}
      </header>

      <form className="add-row" onSubmit={addItem}>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Vara"
          aria-label="Vara"
          maxLength={120}
        />
        <input
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          placeholder="Mängd"
          aria-label="Mängd"
          maxLength={40}
        />
        <button className="button solid" type="submit" disabled={pending || !name.trim()}>
          Lägg till
        </button>
      </form>

      {error && <p className="form-error">{error}</p>}

      {items.length === 0 ? (
        <p className="empty-copy">
          Listan är tom. Be Grok lägga upp ingredienserna, eller skriv in en vara själv.
        </p>
      ) : (
        <ul className="item-list">
          {items.map((item) => (
            <li key={item.id} className={item.checked ? "item checked" : "item"}>
              <label>
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => toggle(item)}
                />
                <span className="item-name">{item.name}</span>
                {item.amount && <span className="item-amount">{item.amount}</span>}
              </label>
              <button type="button" className="icon-button" aria-label={`Ta bort ${item.name}`} onClick={() => remove(item)}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function sortItems(a, b) {
  if (a.checked !== b.checked) return a.checked ? 1 : -1;
  return a.createdAt - b.createdAt;
}
