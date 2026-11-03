import "dotenv/config";
import { Server } from "socket.io";
import httpServer from "./server/index.js"; // Mengimpor default export httpServer native
import { setupKioskSocket } from "./services/kiosks/sockets/kiosk-socket.js"; // Sesuaikan path ini jika beda folder

const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
  },
});

setupKioskSocket(io);

const port = process.env.PORT || 5000;
const host = process.env.HOST || "0.0.0.0";

httpServer.listen(port, host, () => {
  console.log(`🚀 Server is running smoothly on port ${port}`);
});

export { io };
