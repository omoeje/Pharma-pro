import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs-extra";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

dotenv.config();

// Extend Express Request type to include user
declare global {
  namespace Express {
    interface Request {
      user: any;
    }
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_FILE = process.env.NODE_ENV === "production" 
  ? path.join(process.cwd(), "data", "data.db.json") 
  : path.join(__dirname, "data.db.json");

async function startServer() {
  console.log("Starting PharmaFlow Backend Server...");
  console.log("Environment:", process.env.NODE_ENV || "development");
  console.log("Database Path:", DATA_FILE);

  // Ensure directory exists for persistence
  try {
    const dir = path.dirname(DATA_FILE);
    await fs.ensureDir(dir);
    console.log("Data directory ready:", dir);
  } catch (err) {
    console.error("Failed to create data directory:", err);
  }

  // Data persistence helper
  const loadData = async () => {
    try {
      if (await fs.pathExists(DATA_FILE)) {
        console.log("Loading existing database...");
        const data = await fs.readJson(DATA_FILE);
        // Ensure passwords are hashed if they are still "password123" (migration)
        let modified = false;
        for (const s of data.staff) {
          if (s.password === "password123") {
            console.log(`Hashing legacy password for user: ${s.username}`);
            s.password = await bcrypt.hash(s.password, 10);
            modified = true;
          }
        }
        if (modified) {
          await fs.writeJson(DATA_FILE, data, { spaces: 2 });
          console.log("Database migrated to hashed passwords.");
        }
        return data;
      }
    } catch (err) {
      console.error("Error reading database file, using defaults:", err);
    }
    
    console.log("Creating new initial database...");
    // Initial data with hashed passwords
    const initialStaff = [
      { id: "1", name: "John Seller", email: "seller@pharma.com", username: "seller", password: await bcrypt.hash("password123", 10), role: "seller" },
      { id: "2", name: "Jane Admin", email: "admin@pharma.com", username: "admin", password: await bcrypt.hash("password123", 10), role: "admin" },
      { id: "3", name: "Super User", email: "super@pharma.com", username: "super", password: await bcrypt.hash("password123", 10), role: "super_admin" },
    ];

    const initialData = {
      inventory: [
        { id: "1", name: "Paracetamol 500mg", category: "Drug", stock: 150, minThreshold: 50, price: 5.50 },
        { id: "2", name: "Vitamin C 1000mg", category: "Drug", stock: 80, minThreshold: 30, price: 12.00 },
        { id: "3", name: "Surgical Masks (50pcs)", category: "Non-Drug", stock: 200, minThreshold: 100, price: 25.00 },
        { id: "4", name: "Hand Sanitizer 500ml", category: "Non-Drug", stock: 45, minThreshold: 50, price: 15.00 },
      ],
      staff: initialStaff,
      sales: [
        { id: "1", date: "2026-03-01", amount: 12500, items: 45, customerName: "Walk-in", sellerName: "John Seller" },
        { id: "2", date: "2026-03-15", amount: 25000, items: 90, customerName: "Walk-in", sellerName: "John Seller" },
        { id: "3", date: "2026-03-28", amount: 18000, items: 60, customerName: "Walk-in", sellerName: "John Seller" },
        { id: "4", date: "2026-04-01", amount: 32000, items: 110, customerName: "Walk-in", sellerName: "John Seller" },
        { id: "5", date: "2026-04-03", amount: 15000, items: 50, customerName: "Walk-in", sellerName: "John Seller" },
        { id: "6", date: "2026-04-05", amount: 22000, items: 75, customerName: "Walk-in", sellerName: "John Seller" },
        { id: "7", date: "2026-04-06", amount: 18500, items: 65, customerName: "Walk-in", sellerName: "John Seller" },
      ],
      auditTrail: [],
      isSystemPaused: false
    };
    try {
      await fs.writeJson(DATA_FILE, initialData, { spaces: 2 });
      console.log("Initial database saved to", DATA_FILE);
    } catch (err) {
      console.error("Failed to save initial database:", err);
    }
    return initialData;
  };

  let db = await loadData();
  console.log("Database initialized with staff count:", db.staff.length);
  console.log("Available usernames:", db.staff.map(s => s.username).join(", "));

  const JWT_SECRET = process.env.JWT_SECRET || "pharma-default-secret-change-me";
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());
  
  // Health checks for Railway/Cloud Run
  app.get("/health", (req, res) => res.status(200).send("OK"));
  app.get("/api/health", (req, res) => res.json({ status: "ok" }));

  const saveData = async () => {
    await fs.writeJson(DATA_FILE, db, { spaces: 2 });
  };

  // Auth Middleware
  const authenticate = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    const token = authHeader.split(" ")[1];
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
      next();
    } catch (err) {
      res.status(401).json({ error: "Invalid token" });
    }
  };

  // API Routes
  app.get("/api/system/status", (req, res) => {
    res.json({ isSystemPaused: db.isSystemPaused });
  });

  app.post("/api/system/pause", authenticate, async (req, res) => {
    db.isSystemPaused = !db.isSystemPaused;
    db.auditTrail.push({ 
      action: db.isSystemPaused ? "SYSTEM_PAUSED" : "SYSTEM_RESUMED", 
      user: req.user.username,
      timestamp: new Date() 
    });
    await saveData();
    res.json({ isSystemPaused: db.isSystemPaused });
  });

  app.post("/api/system/reset", authenticate, async (req, res) => {
    if (req.user.role !== "super_admin") {
      return res.status(403).json({ error: "Only super_admin can reset database" });
    }
    db.inventory = [
      { id: "1", name: "Paracetamol 500mg", category: "Drug", stock: 150, minThreshold: 50, price: 5.50 },
      { id: "2", name: "Vitamin C 1000mg", category: "Drug", stock: 80, minThreshold: 30, price: 12.00 },
      { id: "3", name: "Surgical Masks (50pcs)", category: "Non-Drug", stock: 200, minThreshold: 100, price: 25.00 },
      { id: "4", name: "Hand Sanitizer 500ml", category: "Non-Drug", stock: 45, minThreshold: 50, price: 15.00 },
    ];
    db.sales = [];
    db.auditTrail = [{ action: "FACTORY_RESET", user: req.user.username, timestamp: new Date() }];
    db.isSystemPaused = false;
    await saveData();
    res.json({ success: true });
  });

  app.get("/api/database", authenticate, (req, res) => {
    if (req.user.role !== "super_admin") {
      return res.status(403).json({ error: "Unauthorized" });
    }
    res.json(db);
  });

  app.post("/api/login", async (req, res) => {
    const { username, password } = req.body;
    console.log(`Login attempt for username: ${username}`);
    const user = db.staff.find(s => s.username === username);
    
    if (user) {
      const isMatch = await bcrypt.compare(password, user.password);
      console.log(`User found. Password match: ${isMatch}`);
      if (isMatch) {
        const { password, ...userWithoutPassword } = user;
        const token = jwt.sign(userWithoutPassword, JWT_SECRET, { expiresIn: "24h" });
        res.json({ ...userWithoutPassword, token });
        return;
      }
    } else {
      console.log(`User not found: ${username}`);
    }
    
    res.status(401).json({ error: "Invalid credentials" });
  });

  app.get("/api/inventory", (req, res) => res.json(db.inventory));
  
  app.post("/api/inventory", authenticate, async (req, res) => {
    const newItem = { ...req.body, id: Date.now().toString() };
    db.inventory.push(newItem);
    db.auditTrail.push({ action: "ADD_ITEM", item: newItem.name, user: req.user.username, timestamp: new Date() });
    await saveData();
    res.json(newItem);
  });

  app.put("/api/inventory/:id", authenticate, async (req, res) => {
    const index = db.inventory.findIndex(i => i.id === req.params.id);
    if (index !== -1) {
      db.inventory[index] = { ...db.inventory[index], ...req.body };
      db.auditTrail.push({ action: "EDIT_ITEM", item: db.inventory[index].name, user: req.user.username, timestamp: new Date() });
      await saveData();
      res.json(db.inventory[index]);
    } else res.status(404).json({ error: "Not found" });
  });

  app.delete("/api/inventory/:id", authenticate, async (req, res) => {
    const item = db.inventory.find(i => i.id === req.params.id);
    db.inventory = db.inventory.filter(i => i.id !== req.params.id);
    if (item) db.auditTrail.push({ action: "DELETE_ITEM", item: item.name, user: req.user.username, timestamp: new Date() });
    await saveData();
    res.json({ success: true });
  });

  app.get("/api/sales", authenticate, (req, res) => {
    const { month, year } = req.query;
    let filteredSales = db.sales;
    if (month && year) {
      const filterStr = `${year}-${month.toString().padStart(2, '0')}`;
      filteredSales = db.sales.filter(s => s.date.startsWith(filterStr));
    }
    res.json(filteredSales);
  });

  app.post("/api/sales", authenticate, async (req, res) => {
    if (db.isSystemPaused) {
      return res.status(403).json({ error: "System is currently paused for maintenance." });
    }
    const { items, total, customerName, sellerName } = req.body;
    
    items.forEach(cartItem => {
      const invItem = db.inventory.find(i => i.id === cartItem.id);
      if (invItem) {
        invItem.stock -= cartItem.quantity;
        db.auditTrail.push({ 
          action: "SALE", 
          item: invItem.name, 
          quantity: cartItem.quantity, 
          customerName,
          user: req.user.username,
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
      sellerName: sellerName || req.user.name || "Unknown"
    };
    db.sales.push(newSale);
    await saveData();
    res.json(newSale);
  });

  app.get("/api/sales/stats", authenticate, (req, res) => {
    const totalRevenue = db.sales.reduce((sum, s) => sum + s.amount, 0);
    const currentMonth = new Date().toISOString().substring(0, 7);
    const monthlySales = db.sales.reduce((acc, s) => {
      const month = s.date.substring(0, 7);
      acc[month] = (acc[month] || 0) + s.amount;
      return acc;
    }, {});
    const currentMonthRevenue = monthlySales[currentMonth] || 0;
    res.json({ totalRevenue, monthlySales, currentMonthRevenue, salesCount: db.sales.length });
  });

  app.get("/api/staff", authenticate, (req, res) => res.json(db.staff));
  
  app.post("/api/staff", authenticate, async (req, res) => {
    const hashedPassword = await bcrypt.hash(req.body.password, 10);
    const newStaff = { ...req.body, password: hashedPassword, id: Date.now().toString() };
    db.staff.push(newStaff);
    await saveData();
    res.json(newStaff);
  });

  app.delete("/api/staff/:id", authenticate, async (req, res) => {
    db.staff = db.staff.filter(s => s.id !== req.params.id);
    await saveData();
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
    console.log("Serving static files from:", distPath);
    if (!fs.existsSync(distPath)) {
      console.warn("WARNING: /dist folder not found! Build might have failed.");
    } else {
      console.log("Dist folder exists. Contents:", fs.readdirSync(distPath));
    }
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
