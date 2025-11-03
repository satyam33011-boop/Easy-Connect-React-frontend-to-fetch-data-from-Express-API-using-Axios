const fs = require("fs");
const { execSync } = require("child_process");

fs.mkdirSync("banking-app", { recursive: true });
process.chdir("banking-app");

fs.writeFileSync("package.json", JSON.stringify({
  name: "banking-app",
  version: "1.0.0",
  main: "server.js",
  dependencies: {
    express: "^4.18.2",
    jsonwebtoken: "^9.0.2",
    cors: "^2.8.5",
    "body-parser": "^1.20.2"
  },
  scripts: {
    start: "node server.js",
    client: "npm start --prefix client",
    dev: "concurrently \"npm run start\" \"npm run client\""
  }
}, null, 2));

fs.writeFileSync("server.js", `
const express = require("express");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const bodyParser = require("body-parser");

const app = express();
app.use(cors());
app.use(bodyParser.json());

const users = [{ id: 1, username: "user1", password: "password1", balance: 1000 }];
const JWT_SECRET = "your_secret_key";

function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) return res.sendStatus(401);
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
}

app.post("/login", (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username && u.password === password);
  if (!user) return res.status(401).json({ message: "Invalid credentials" });
  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: "1h" });
  res.json({ token });
});

app.get("/balance", authenticateToken, (req, res) => {
  const user = users.find(u => u.id === req.user.id);
  res.json({ balance: user.balance });
});

app.listen(5000, () => console.log("Server running on port 5000"));
`);

execSync("npm install express jsonwebtoken cors body-parser concurrently", { stdio: "inherit" });

execSync("npx create-react-app client", { stdio: "inherit" });
process.chdir("client");
execSync("npm install axios", { stdio: "inherit" });

fs.writeFileSync("src/App.js", `
import React, { useState } from "react";
import axios from "axios";

function App() {
  const [token, setToken] = useState("");
  const [balance, setBalance] = useState(null);
  const [form, setForm] = useState({ username: "", password: "" });

  const handleLogin = async () => {
    try {
      const res = await axios.post("http://localhost:5000/login", form);
      setToken(res.data.token);
      alert("Login successful!");
    } catch {
      alert("Invalid credentials");
    }
  };

  const fetchBalance = async () => {
    try {
      const res = await axios.get("http://localhost:5000/balance", {
        headers: { Authorization: \Bearer \${token}\ },
      });
      setBalance(res.data.balance);
    } catch {
      alert("Error fetching balance");
    }
  };

  return (
    <div style={{ padding: "30px" }}>
      <h2>Banking App</h2>
      <input
        type="text"
        placeholder="Username"
        value={form.username}
        onChange={(e) => setForm({ ...form, username: e.target.value })}
      />
      <br />
      <input
        type="password"
        placeholder="Password"
        value={form.password}
        onChange={(e) => setForm({ ...form, password: e.target.value })}
      />
      <br />
      <button onClick={handleLogin}>Login</button>
      <br />
      <button onClick={fetchBalance} disabled={!token}>
        Get Balance
      </button>
      {balance !== null && <h3>Your Balance: ₹{balance}</h3>}
    </div>
  );
}

export default App;
`);

console.log("\\n✅ Setup complete!");
console.log("Run commands below:");
console.log("1️⃣  cd banking-app");
console.log("2️⃣  node server.js  (starts backend)");

console.log("3️⃣  cd client && npm start  (starts React frontend)");
