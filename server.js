const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const path = require("path");
const jwt = require("jsonwebtoken");
const config = require("./config.js");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.use(cors());
app.use(express.static(path.join(__dirname, "public")));

/**
 * Token endpoint: signs a JWT using the provided signing key (for demo use only).
 * The key must match the Custom JWT provider's Signing Key in Atlas Charts.
 */
app.post("/api/token", (req, res) => {
  const signingKey = req.body && req.body.signingKey;
  if (!signingKey || typeof signingKey !== "string") {
    return res.status(400).json({ error: "Missing signingKey" });
  }
  const token = jwt.sign(
    { sub: "demo-user" },
    signingKey,
    { expiresIn: config.expiresIn }
  );
  res.json({ bearerToken: token });
});

app.get("/", (_, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Atlas Charts embedding demo running at http://localhost:${PORT}`);
});
