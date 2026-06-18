import { Router } from "express";
import { db } from "../db/index.js";
import { orders, customers } from "../db/schema.js";
import { desc, sql, eq } from "drizzle-orm";

export const ordersRouter = Router();

// Get all orders with customer info
ordersRouter.get("/", async (req, res) => {
  try {
    const { status, region, limit = "50", offset = "0" } = req.query;

    let query = sql`
      SELECT o.id, o.order_date, o.status, o.total_amount,
        c.name as customer_name, c.region, c.city
      FROM orders o
      JOIN customers c ON o.customer_id = c.id
      WHERE 1=1
    `;

    if (status) query = sql`${query} AND o.status = ${status}`;
    if (region) query = sql`${query} AND c.region = ${region}`;

    query = sql`${query} ORDER BY o.order_date DESC LIMIT ${parseInt(limit as string)} OFFSET ${parseInt(offset as string)}`;

    const result = await db.execute(query);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

// Get order by id with items
ordersRouter.get("/:id", async (req, res) => {
  try {
    const order = await db.execute(sql`
      SELECT o.id, o.order_date, o.status, o.total_amount,
        c.name as customer_name, c.region, c.city
      FROM orders o
      JOIN customers c ON o.customer_id = c.id
      WHERE o.id = ${req.params.id}
    `);

    if (!order.rows.length)
      return res.status(404).json({ error: "Order not found" });

    const items = await db.execute(sql`
      SELECT oi.quantity, oi.unit_price,
        p.name as product_name, p.category
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ${req.params.id}
    `);

    res.json({ ...order.rows[0], items: items.rows });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch order" });
  }
});

// Get order stats
ordersRouter.get("/stats/summary", async (req, res) => {
  try {
    const result = await db.execute(sql`
      SELECT 
        COUNT(*) as total_orders,
        SUM(total_amount) as total_revenue,
        AVG(total_amount) as avg_order_value,
        COUNT(CASE WHEN status = 'delivered' THEN 1 END) as delivered,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled,
        COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing
      FROM orders
    `);
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch order stats" });
  }
});

// Get monthly revenue trend
ordersRouter.get("/stats/monthly-revenue", async (req, res) => {
  try {
    const result = await db.execute(sql`
      SELECT 
        TO_CHAR(order_date, 'YYYY-MM') as month,
        SUM(total_amount) as revenue,
        COUNT(*) as total_orders
      FROM orders
      WHERE status = 'delivered'
      GROUP BY TO_CHAR(order_date, 'YYYY-MM')
      ORDER BY month ASC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch monthly revenue" });
  }
});

// Get revenue by region
ordersRouter.get("/stats/by-region", async (req, res) => {
  try {
    const result = await db.execute(sql`
      SELECT 
        c.region,
        COUNT(o.id) as total_orders,
        SUM(o.total_amount) as total_revenue
      FROM orders o
      JOIN customers c ON o.customer_id = c.id
      WHERE o.status = 'delivered'
      GROUP BY c.region
      ORDER BY total_revenue DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch region stats" });
  }
});
