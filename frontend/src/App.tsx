import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { api } from "./services/api";

type Product = { id: string; name: string; price: string };
type Order = { id: string; status: string; totalAmount: string; items: { productName: string }[] };

export default function App() {
  const [token, setToken] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState("");

  const fail = (e: Error) => setMessage(e.message);

  useEffect(() => { api("/products").then(setProducts).catch(fail); }, []);

  useEffect(() => {
    if (!token) return;
    const load = () => api("/orders", token).then(setOrders).catch(fail);
    load();
    const timer = setInterval(load, 2000);
    return () => clearInterval(timer);
  }, [token]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const mode = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
    try {
      const data = await api(`/auth/${mode}`, undefined, form);
      setToken(data.accessToken);
      setMessage("");
    } catch (e) { fail(e as Error); }
  };

  const newKey = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  const buy = (productId: string) =>
    api("/orders", token, { items: [{ productId, quantity: productId === "prod-desk" ? 2 : 1 }] }, { "Idempotency-Key": newKey() })
      .then(() => setMessage("Order placed"))
      .catch(fail);

  return (
    <main style={styles.page}>
      <h1 style={styles.title}>Shop</h1>

      <p role="status" style={message ? styles.message : undefined}>{message}</p>

      {!token && (
        <form onSubmit={submit} style={{ ...styles.card, ...styles.form }}>
          <input name="username" placeholder="Username (register only)" style={styles.input} />
          <input name="email" type="email" placeholder="Email" required style={styles.input} />
          <input name="password" type="password" placeholder="Password (8+)" required style={styles.input} />
          <div style={styles.actions}>
            <button value="login" style={{ ...styles.button, flex: 1 }}>Log in</button>
            <button value="register" style={{ ...styles.button, ...styles.secondary, flex: 1 }}>Register</button>
          </div>
        </form>
      )}

      <h2 style={styles.subtitle}>Products</h2>
      <ul style={styles.list}>
        {products.map((p) => (
          <li key={p.id} style={{ ...styles.card, ...styles.row }}>
            <div>
              <div style={styles.name}>{p.name}</div>
              <div style={styles.price}>${p.price}</div>
            </div>
            {token && (
              <button onClick={() => buy(p.id)} style={styles.button}>
                Buy{p.id === "prod-desk" && " 2 (payment fails)"}
              </button>
            )}
          </li>
        ))}
      </ul>

      {token && <h2 style={styles.subtitle}>My orders</h2>}
      <ul style={styles.list}>
        {orders.map((o) => (
          <li key={o.id} style={{ ...styles.card, ...styles.row }}>
            <div>
              <div style={styles.name}>{o.items.map((i) => i.productName).join(", ")}</div>
              <div style={styles.price}>${o.totalAmount}</div>
            </div>
            <span style={{ ...styles.badge, ...statusColor(o.status) }}>{o.status}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}

// Yellow = waiting, red = failed, green = everything else.
const statusColor = (status: string): CSSProperties => {
  if (status === "PENDING") return { background: "#fef3c7", color: "#92400e" };
  if (/FAIL|CANCEL|REJECT/i.test(status)) return { background: "#fee2e2", color: "#991b1b" };
  return { background: "#dcfce7", color: "#166534" };
};

const styles: Record<string, CSSProperties> = {
  page: { fontFamily: "system-ui", maxWidth: 600, margin: "2rem auto", padding: "0 1rem" },
  title: { fontSize: "2rem", marginBottom: "1rem" },
  subtitle: { fontSize: "1.25rem", margin: "2rem 0 0.75rem" },
  message: { padding: "0.75rem 1rem", borderRadius: 8, background: "#eff6ff", color: "#1e40af" },
  card: { border: "1px solid #e5e7eb", borderRadius: 10, padding: "1rem", background: "#fff", color: "#111827" },
  form: { display: "flex", flexDirection: "column", gap: "0.75rem" },
  input: { padding: "0.65rem 0.75rem", border: "1px solid #d1d5db", borderRadius: 8, fontSize: "1rem" },
  actions: { display: "flex", gap: "0.75rem" },
  button: { padding: "0.6rem 1rem", border: "1px solid #2563eb", borderRadius: 8, background: "#2563eb", color: "#fff", fontWeight: 600, cursor: "pointer" },
  secondary: { background: "#fff", color: "#2563eb" },
  list: { listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "0.75rem" },
  row: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem" },
  name: { fontWeight: 600 },
  price: { color: "#6b7280", marginTop: 4 },
  badge: { padding: "0.25rem 0.75rem", borderRadius: 999, fontSize: "0.8rem", fontWeight: 700 },
};