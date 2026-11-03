import express from "express";
import http from "http";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import ErrorHandler from "../middlewares/error.js";
import routes from "../routes/index.js";

const app = express();
const httpServer = http.createServer(app); // Ini yang dibutuhkan oleh Socket.IO nanti

app.set("trust proxy", 1);
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: false,
  }),
);

app.use(express.json());
app.use(cookieParser());
app.use("/api", routes);

app.use(ErrorHandler);

// Ekspor httpServer dan app secara terpisah agar bersih
export { app };
export default httpServer;
