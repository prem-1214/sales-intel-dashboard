import { Router } from "express";
import { db } from "../db/index.js";
import { products } from "../db/schema.js";
import { asc, desc, sql } from "drizzle-orm";

export const productsRouter = Router();

// Get all products
productsRouter.get("/", async (req, res) => {
  try {
    const result = await db.select().from(products).orderBy(asc(products.name));
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

// Get product by id
productsRouter.get("/:id", async (req, res) => {
  try {
    const result = await db
      .select()
      .from(products)
      .where(sql`${products.id} = ${req.params.id}`);
    if (!result.length)
      return res.status(404).json({ error: "Product not found" });
    res.json(result[0]);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch product" });
  }
});

// Get top selling products
productsRouter.get("/stats/top-selling", async (req, res) => {
  try {
    const result = await db.execute(sql`
      SELECT p.id, p.name, p.category,
        SUM(oi.quantity) as total_sold,
        SUM(oi.quantity * oi.unit_price) as total_revenue
      FROM products p
      JOIN order_items oi ON p.id = oi.product_id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.status = 'delivered'
      GROUP BY p.id, p.name, p.category
      ORDER BY total_revenue DESC
      LIMIT 10
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch top selling products" });
  }
});
