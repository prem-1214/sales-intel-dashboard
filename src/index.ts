import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { ordersRouter } from "./routes/orders.js";
import { productsRouter } from "./routes/products.js";
import { inventoryRouter } from "./routes/inventory.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok", server: "sales-intel" });
});

app.use("/api/orders", ordersRouter);
app.use("/api/products", productsRouter);
app.use("/api/inventory", inventoryRouter);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
