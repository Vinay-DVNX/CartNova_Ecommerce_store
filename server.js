const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3001;
const DATA_DIR = path.join(__dirname, "data");

function readData(file) {
  try { return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), "utf8")); }
  catch { return []; }
}
function writeData(file, data) {
  fs.writeFileSync(path.join(DATA_DIR, file), JSON.stringify(data, null, 2));
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: process.env.SESSION_SECRET || "cartnova-demo-secret-change-before-deployment",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 1000 * 60 * 60 * 4 }
}));
app.use(express.static(path.join(__dirname, "public")));

function currentUser(req) {
  if (!req.session.userId) return null;
  const user = readData("users.json").find(u => u.id === req.session.userId);
  return user ? { id: user.id, name: user.name, email: user.email } : null;
}
function requireLogin(req, res, next) {
  if (!currentUser(req)) return res.status(401).json({ message: "Please log in to continue." });
  next();
}

app.get("/api/products", (req, res) => res.json(readData("products.json")));
app.get("/api/products/:id", (req, res) => {
  const product = readData("products.json").find(p => p.id === Number(req.params.id));
  if (!product) return res.status(404).json({ message: "Product not found." });
  res.json(product);
});
app.get("/api/me", (req, res) => res.json({ user: currentUser(req) }));

app.post("/api/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 6)
    return res.status(400).json({ message: "Enter your name, a valid email and a password of at least 6 characters." });
  const users = readData("users.json");
  if (users.some(u => u.email.toLowerCase() === email.trim().toLowerCase()))
    return res.status(409).json({ message: "An account with this email already exists." });
  const user = { id: Date.now().toString(), name: name.trim(), email: email.trim().toLowerCase(), passwordHash: await bcrypt.hash(password, 10), createdAt: new Date().toISOString() };
  users.push(user); writeData("users.json", users);
  req.session.userId = user.id;
  res.status(201).json({ user: { id: user.id, name: user.name, email: user.email } });
});
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;
  const user = readData("users.json").find(u => u.email === String(email || "").trim().toLowerCase());
  if (!user || !(await bcrypt.compare(password || "", user.passwordHash)))
    return res.status(401).json({ message: "Email or password is incorrect." });
  req.session.userId = user.id;
  res.json({ user: { id: user.id, name: user.name, email: user.email } });
});
app.post("/api/logout", (req, res) => req.session.destroy(() => res.json({ message: "Logged out." })));

app.post("/api/orders", requireLogin, (req, res) => {
  const { items, address, phone } = req.body;
  if (!Array.isArray(items) || !items.length || !address || !phone)
    return res.status(400).json({ message: "Add items, delivery address and phone number." });
  const products = readData("products.json");
  const orderItems = [];
  for (const item of items) {
    const product = products.find(p => p.id === Number(item.productId));
    const quantity = Math.max(1, Math.min(20, Number(item.quantity) || 1));
    if (!product || product.stock < quantity) return res.status(400).json({ message: "A product is unavailable or has insufficient stock." });
    orderItems.push({ productId: product.id, name: product.name, price: product.price, quantity });
  }
  const total = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  for (const item of orderItems) {
    const p = products.find(x => x.id === item.productId); p.stock -= item.quantity;
  }
  writeData("products.json", products);
  const order = { id: "CN" + Date.now(), userId: req.session.userId, items: orderItems, total, address: String(address).trim(), phone: String(phone).trim(), paymentMethod: "Cash on Delivery", status: "Order placed", createdAt: new Date().toISOString() };
  const orders = readData("orders.json"); orders.push(order); writeData("orders.json", orders);
  res.status(201).json({ order });
});
app.get("/api/orders", requireLogin, (req, res) => {
  res.json(readData("orders.json").filter(o => o.userId === req.session.userId).reverse());
});

app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(PORT, () => console.log(`CartNova server running at http://localhost:${PORT}`));
