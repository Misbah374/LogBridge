const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const app = express();

app.use(cors());

// middleware to read JSON
app.use(express.json());

// serve frontend
app.use(express.static(path.join(__dirname, "web")));

const PORT = 3000;

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "web", "index.html"));
});

app.get("/fields", (req, res) => {
  try {
    const content = fs.readFileSync("track.txt", "utf-8");
    const firstLine = content.split("\n")[0];

    if (!firstLine.startsWith("FIELDS:")) {
      return res.json({ fields: [] });
    }

    const fields = firstLine
      .replace("FIELDS:", "")
      .split(",")
      .map(f => f.trim());

    res.json({ fields });

  } catch (err) {
    console.error(err);
    res.json({ fields: [] });
  }
});

// sync route
app.post("/sync", (req, res) => {
  const data = req.body.data;

  if (!data) {
    return res.status(400).json({ status: "FAIL", message: "No data received" });
  }

  try {
    fs.appendFileSync("track.txt", data + "\n");
    console.log("Data received and saved");

    res.json({ status: "SUCCESS" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: "FAIL" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});