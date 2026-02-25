import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("ethos.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS brands (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT,
    values_list TEXT, -- Comma separated values like 'sustainability,ethical'
    image_url TEXT,
    website TEXT
  );

  CREATE TABLE IF NOT EXISTS saved_brands (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    brand_id INTEGER,
    saved_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(brand_id) REFERENCES brands(id)
  );

  CREATE TABLE IF NOT EXISTS boards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS board_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    board_id INTEGER,
    brand_id INTEGER,
    FOREIGN KEY(board_id) REFERENCES boards(id),
    FOREIGN KEY(brand_id) REFERENCES brands(id)
  );
`);

// Seed data if empty
const brandCount = db.prepare("SELECT COUNT(*) as count FROM brands").get() as { count: number };
if (brandCount.count === 0) {
  const insertBrand = db.prepare("INSERT INTO brands (name, description, category, values_list, image_url, website) VALUES (?, ?, ?, ?, ?, ?)");
  const brands = [
    ["Everlane", "Radical transparency in fashion.", "Fashion", "Sustainability, Transparency", "https://picsum.photos/seed/everlane/400/600", "https://everlane.com"],
    ["Patagonia", "Business to save our home planet.", "Fashion", "Sustainability, Activism", "https://picsum.photos/seed/patagonia/400/500", "https://patagonia.com"],
    ["Floyd", "Modern furniture for modern living.", "Furniture", "Quality, Longevity", "https://picsum.photos/seed/floyd/400/700", "https://floydhome.com"],
    ["Glossier", "Beauty products inspired by real life.", "Makeup", "Individualism, Minimalist", "https://picsum.photos/seed/glossier/400/450", "https://glossier.com"],
    ["Allbirds", "Sustainable shoes made from wool.", "Fashion", "Sustainability, Comfort", "https://picsum.photos/seed/allbirds/400/550", "https://allbirds.com"],
    ["Aesop", "Skin, hair and body care.", "Makeup", "Quality, Design", "https://picsum.photos/seed/aesop/400/650", "https://aesop.com"],
    ["Article", "Mid-century modern furniture.", "Furniture", "Direct-to-consumer, Value", "https://picsum.photos/seed/article/400/400", "https://article.com"],
    ["Rare Beauty", "Makeup made to feel good in.", "Makeup", "Mental Health, Inclusivity", "https://picsum.photos/seed/rare/400/620", "https://rarebeauty.com"],
  ];
  brands.forEach(b => insertBrand.run(...b));
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/db-status", (req, res) => {
    try {
      db.prepare("SELECT 1").get();
      res.json({ status: "connected", message: "Database connection active" });
    } catch (error: any) {
      res.status(500).json({ status: "error", message: error.message });
    }
  });

  app.get("/api/brands", (req, res) => {
    const category = req.query.category;
    let query = "SELECT * FROM brands";
    const params = [];
    if (category && category !== "All") {
      query += " WHERE category = ?";
      params.push(category);
    }
    const brands = db.prepare(query).all(...params);
    res.json(brands);
  });

  app.get("/api/saved", (req, res) => {
    const saved = db.prepare(`
      SELECT b.* FROM brands b
      JOIN saved_brands s ON b.id = s.brand_id
      ORDER BY s.saved_at DESC
    `).all();
    res.json(saved);
  });

  app.post("/api/save", (req, res) => {
    const { brandId } = req.body;
    try {
      const exists = db.prepare("SELECT id FROM saved_brands WHERE brand_id = ?").get(brandId);
      if (exists) {
        db.prepare("DELETE FROM saved_brands WHERE brand_id = ?").run(brandId);
        res.json({ status: "unsaved", brandId });
      } else {
        db.prepare("INSERT INTO saved_brands (brand_id) VALUES (?)").run(brandId);
        res.json({ status: "saved", brandId });
      }
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
