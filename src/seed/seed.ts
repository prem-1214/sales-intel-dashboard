import { faker } from "@faker-js/faker";
import { db } from "../db/index.js";
import { products, customers, orders, orderItems } from "../db/schema.js";

const regions = ["North", "South", "East", "West", "Central"];
const cities: Record<string, string[]> = {
  North: ["Delhi", "Chandigarh", "Ludhiana"],
  South: ["Chennai", "Bangalore", "Hyderabad"],
  East: ["Kolkata", "Bhubaneswar", "Patna"],
  West: ["Mumbai", "Ahmedabad", "Vadodara"],
  Central: ["Bhopal", "Nagpur", "Indore"],
};

const productData = [
  { name: "Industrial Pump", category: "Machinery", price: "45000" },
  { name: "Steel Pipes", category: "Raw Material", price: "12000" },
  { name: "Electric Motor", category: "Machinery", price: "28000" },
  { name: "Control Panel", category: "Electronics", price: "35000" },
  { name: "Hydraulic Jack", category: "Tools", price: "8500" },
  { name: "Safety Valves", category: "Components", price: "3200" },
  { name: "Conveyor Belt", category: "Machinery", price: "55000" },
  { name: "Pressure Gauge", category: "Instruments", price: "1800" },
  { name: "Welding Machine", category: "Tools", price: "22000" },
  { name: "Air Compressor", category: "Machinery", price: "38000" },
];

async function seed() {
  console.log("Seeding products...");
  const insertedProducts = await db
    .insert(products)
    .values(
      productData.map((p) => ({
        ...p,
        stockQuantity: faker.number.int({ min: 10, max: 500 }),
      })),
    )
    .returning();

  console.log("Seeding customers...");
  const customerData = Array.from({ length: 100 }, () => {
    const region = faker.helpers.arrayElement(regions);
    return {
      name: faker.company.name(),
      region,
      city: faker.helpers.arrayElement(cities[region]),
      email: faker.internet.email(),
    };
  });
  const insertedCustomers = await db
    .insert(customers)
    .values(customerData)
    .returning();

  console.log("Seeding orders...");
  for (let i = 0; i < 1000; i++) {
    const customer = faker.helpers.arrayElement(insertedCustomers);
    const numItems = faker.number.int({ min: 1, max: 5 });
    const selectedProducts = faker.helpers.arrayElements(
      insertedProducts,
      numItems,
    );

    let totalAmount = 0;
    const items = selectedProducts.map((product) => {
      const quantity = faker.number.int({ min: 1, max: 20 });
      const unitPrice = parseFloat(product.price);
      totalAmount += quantity * unitPrice;
      return {
        productId: product.id,
        quantity,
        unitPrice: product.price,
      };
    });

    const order = await db
      .insert(orders)
      .values({
        customerId: customer.id,
        orderDate: faker.date.between({ from: "2024-01-01", to: "2025-06-01" }),
        status: faker.helpers.arrayElement([
          "pending",
          "delivered",
          "cancelled",
          "processing",
        ]),
        totalAmount: totalAmount.toFixed(2),
      })
      .returning();

    await db.insert(orderItems).values(
      items.map((item) => ({
        ...item,
        orderId: order[0].id,
      })),
    );

    if (i % 100 === 0) console.log(`${i} orders seeded...`);
  }

  console.log("Seeding complete!");
  process.exit(0);
}

seed().catch(console.error);
