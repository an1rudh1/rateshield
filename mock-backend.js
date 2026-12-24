const express = require("express");
const app = express();

app.use("/users", (req, res) => {
  res.json({ message: "Hello from the backend", method: req.method });
});

app.listen(4000, () => console.log("Mock backend on port 4000"));
