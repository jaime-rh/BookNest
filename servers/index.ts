import dotenv from "dotenv"; 
dotenv.config(); //cargar variables de entorno
import express from "express";
import authRoutes from "./routes/auth.js";
import gameRatingsRoutes from "./routes/game-ratings.js";
import wishlistRoutes from "./routes/wishlist.js";
import profileRoutes from "./routes/profile.js";
import favoritesRoutes from "./routes/favorites.js";
import followersRoutes from "./routes/followers.js";
import path from "path";
import cors from "cors";

const app = express();

// Habilitar CORS para permitir peticiones desde tu frontend
app.use(cors({
  origin: "http://localhost:5173", // frontend en Vite
  credentials: true
}));

// Middleware para leer JSON en el body
app.use(express.json());

// Montar rutas de autenticación
app.use("/api/auth", authRoutes);
app.use("/api/game-ratings", gameRatingsRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/favorites", favoritesRoutes);
app.use("/api/followers", followersRoutes);
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));
// Arrancar servidor
app.listen(3001, () => {
  console.log("✅ Servidor backend corriendo en http://localhost:3001");
});
