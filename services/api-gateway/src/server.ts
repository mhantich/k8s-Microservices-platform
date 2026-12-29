import "dotenv/config";
import app from "./app.js";

const PORT = Number(process.env.PORT) || 3000;
const server = app.listen(PORT, () => console.log(`🚀 API Gateway on http://localhost:${PORT}`));

for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}
