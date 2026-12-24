const express = require("express");
const gateway = require("./routes/gateway");

const app = express();
const PORT = process.env.PORT || 8080;

app.get("/health", (req, res) => res.json({ status: "ok" }));

// keep this last, it catches everything else
app.use(gateway);

app.listen(PORT, () => console.log(`RateShield on port ${PORT}`));
