const express = require("express");
const app = express();

app.use("/users", (req, res) => {
  res.json({ message: "Hello from the backend", method: req.method });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Mock backend on port ${PORT}`));
