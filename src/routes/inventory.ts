import { Router } from "express";
import { db } from "../db/index.js";
import { products } from "../db/schema.js";
import { sql, asc } from "drizzle-orm";

export const inventoryRouter = Router();

// Get all inventory
inventoryRouter.get("/", async (req, res) => {
  try {
    const result = await db.execute(sql`
      SELECT 
        p.id, p.name, p.category, p.price, p.stock_quantity,
        CASE 
          WHEN p.stock_quantity = 0 THEN 'out_of_stock'
          WHEN p.stock_quantity < 50 THEN 'low_stock'
          ELSE 'in_stock'
        END as stock_status
      FROM products p
      ORDER BY p.stock_quantity ASC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch inventory" });
  }
});

// Get low stock items
inventoryRouter.get("/low-stock", async (req, res) => {
  try {
    const result = await db.execute(sql`
      SELECT id, name, category, price, stock_quantity
      FROM products
      WHERE stock_quantity < 50
      ORDER BY stock_quantity ASC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch low stock items" });
  }
});

// Get inventory summary
inventoryRouter.get("/summary", async (req, res) => {
  try {
    const result = await db.execute(sql`
      SELECT
        COUNT(*) as total_products,
        SUM(stock_quantity) as total_stock,
        COUNT(CASE WHEN stock_quantity = 0 THEN 1 END) as out_of_stock,
        COUNT(CASE WHEN stock_quantity < 50 AND stock_quantity > 0 THEN 1 END) as low_stock,
        COUNT(CASE WHEN stock_quantity >= 50 THEN 1 END) as in_stock,
        SUM(stock_quantity * price::numeric) as total_inventory_value
      FROM products
    `);
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch inventory summary" });
  }
});

// Get inventory by category
inventoryRouter.get("/by-category", async (req, res) => {
  try {
    const result = await db.execute(sql`
      SELECT
        category,
        COUNT(*) as total_products,
        SUM(stock_quantity) as total_stock,
        SUM(stock_quantity * price::numeric) as category_value
      FROM products
      GROUP BY category
      ORDER BY category_value DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch category inventory" });
  }
});
