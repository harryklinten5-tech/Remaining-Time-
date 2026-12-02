import app from "./index.js";

const port = Number(process.env.PORT || 4000);
app.listen(port, () => {
  console.log(`Remaining Time Keka demo API listening on http://localhost:${port}`);
});
