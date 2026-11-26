import "dotenv/config";
import app from "./server/index.js";

const port = process.env.PORT || 5000;
const host = process.env.HOST || "0.0.0.0";

app.listen(port, host, () => {
  console.log(`🚀 Server is running smoothly on port ${port}`);
});
