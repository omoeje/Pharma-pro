import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  console.log("Starting PharmaFlow Backend Server...");
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Mock Database (In-memory for this environment)
  let inventory = [
    { id: "1", name: "Paracetamol 500mg", category: "Drug", stock: 150, minThreshold: 50, price: 5.50 },
    { id: "2", name: "Vitamin C 1000mg", category: "Drug", stock: 80, minThreshold: 30, price: 12.00 },
    { id: "3", name: "Surgical Masks (50pcs)", category: "Non-Drug", stock: 200, minThreshold: 100, price: 25.00 },
    { id: "4", name: "Hand Sanitizer 500ml", category: "Non-Drug", stock: 45, minThreshold: 50, price: 15.00 },
  ];

  let staff = [
    { id: "1", name: "John Seller", email: "seller@pharma.com", username: "seller", password: "password123", role: "seller" },
    { id: "2", name: "Jane Admin", email: "admin@pharma.com", username: "admin", password: "password123", role: "admin" },
    { id: "3", name: "Super User", email: "super@pharma.com", username: "super", password: "password123", role: "super_admin" },
  ];

  let sales = [
    { id: "1", date: "2026-03-01", amount: 12500, items: 45, customerName: "Walk-in", sellerName: "John Seller" },
    { id: "2", date: "2026-03-15", amount: 25000, items: 90, customerName: "Walk-in", sellerName: "John Seller" },
    { id: "3", date: "2026-03-28", amount: 18000, items: 60, customerName: "Walk-in", sellerName: "John Seller" },
    { id: "4", date: "2026-04-01", amount: 32000, items: 110, customerName: "Walk-in", sellerName: "John Seller" },
    { id: "5", date: "2026-04-03", amount: 15000, items: 50, customerName: "Walk-in", sellerName: "John Seller" },
    { id: "6", date: "2026-04-05", amount: 22000, items: 75, customerName: "Walk-in", sellerName: "John Seller" },
    { id: "7", date: "2026-04-06", amount: 18500, items: 65, customerName: "Walk-in", sellerName: "John Seller" },
  ];

  let auditTrail = [];
  let isSystemPaused = false;

  // API Routes
  app.get("/api/system/status", (req, res) => {
    console.log("GET /api/system/status - isSystemPaused:", isSystemPaused);
    res.json({ isSystemPaused });
  });

  app.post("/api/system/pause", (req, res) => {
    isSystemPaused = !isSystemPaused;
    auditTrail.push({ action: isSystemPaused ? "SYSTEM_PAUSED" : "SYSTEM_RESUMED", timestamp: new Date() });
    res.json({ isSystemPaused });
  });

  app.post("/api/system/reset", (req, res) => {
    inventory = [
      { id: "1", name: "Paracetamol 500mg", category: "Drug", stock: 150, minThreshold: 50, price: 5.50 },
      { id: "2", name: "Vitamin C 1000mg", category: "Drug", stock: 80, minThreshold: 30, price: 12.00 },
      { id: "3", name: "Surgical Masks (50pcs)", category: "Non-Drug", stock: 200, minThreshold: 100, price: 25.00 },
      { id: "4", name: "Hand Sanitizer 500ml", category: "Non-Drug", stock: 45, minThreshold: 50, price: 15.00 },
    ];
    sales = [];
    auditTrail = [{ action: "FACTORY_RESET", timestamp: new Date() }];
    isSystemPaused = false;
    res.json({ success: true });
  });

  app.get("/api/database", (req, res) => {
    res.json({ inventory, staff, sales, auditTrail, isSystemPaused });
  });

  app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    const user = staff.find(s => s.username === username && s.password === password);
    if (user) {
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } else {
      res.status(401).json({ error: "Invalid credentials" });
    }
  });

  app.get("/api/inventory", (req, res) => res.json(inventory));
  
  app.post("/api/inventory", (req, res) => {
    const newItem = { ...req.body, id: Date.now().toString() };
    inventory.push(newItem);
    auditTrail.push({ action: "ADD_ITEM", item: newItem.name, timestamp: new Date() });
    res.json(newItem);
  });

  app.put("/api/inventory/:id", (req, res) => {
    const index = inventory.findIndex(i => i.id === req.params.id);
    if (index !== -1) {
      inventory[index] = { ...inventory[index], ...req.body };
      auditTrail.push({ action: "EDIT_ITEM", item: inventory[index].name, timestamp: new Date() });
      res.json(inventory[index]);
    } else res.status(404).json({ error: "Not found" });
  });

  app.delete("/api/inventory/:id", (req, res) => {
    const item = inventory.find(i => i.id === req.params.id);
    inventory = inventory.filter(i => i.id !== req.params.id);
    if (item) auditTrail.push({ action: "DELETE_ITEM", item: item.name, timestamp: new Date() });
    res.json({ success: true });
  });

  app.get("/api/sales", (req, res) => {
    const { month, year } = req.query;
    let filteredSales = sales;
    if (month && year) {
      const filterStr = `${year}-${month.toString().padStart(2, '0')}`;
      filteredSales = sales.filter(s => s.date.startsWith(filterStr));
    }
    res.json(filteredSales);
  });

  app.post("/api/sales", (req, res) => {
    if (isSystemPaused) {
      return res.status(403).json({ error: "System is currently paused for maintenance." });
    }
    const { items, total, customerName, sellerName } = req.body;
    // Atomic stock deduction logic
    items.forEach(cartItem => {
      const invItem = inventory.find(i => i.id === cartItem.id);
      if (invItem) {
        invItem.stock -= cartItem.quantity;
        auditTrail.push({ 
          action: "SALE", 
          item: invItem.name, 
          quantity: cartItem.quantity, 
          customerName,
          timestamp: new Date() 
        });
      }
    });
    const newSale = { 
      id: Date.now().toString(), 
      date: new Date().toISOString().split('T')[0], 
      amount: total, 
      items: items.length,
      customerName,
      sellerName: sellerName || "Unknown"
    };
    sales.push(newSale);
    res.json(newSale);
  });

  app.get("/api/sales/stats", (req, res) => {
    const totalRevenue = sales.reduce((sum, s) => sum + s.amount, 0);
    const currentMonth = new Date().toISOString().substring(0, 7);
    const monthlySales = sales.reduce((acc, s) => {
      const month = s.date.substring(0, 7);
      acc[month] = (acc[month] || 0) + s.amount;
      return acc;
    }, {});
    const currentMonthRevenue = monthlySales[currentMonth] || 0;
    res.json({ totalRevenue, monthlySales, currentMonthRevenue, salesCount: sales.length });
  });

  app.get("/api/staff", (req, res) => res.json(staff));
  
  app.post("/api/staff", (req, res) => {
    const newStaff = { ...req.body, id: Date.now().toString() };
    staff.push(newStaff);
    res.json(newStaff);
  });

  app.delete("/api/staff/:id", (req, res) => {
    staff = staff.filter(s => s.id !== req.params.id);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
