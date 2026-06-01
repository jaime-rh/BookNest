import { Router } from "express";
import { pool } from "../db.js";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import multer from "multer";
import path from "path";
dotenv.config();

const router = Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + "-" + file.originalname;
    cb(null, uniqueName);
  },
});

const upload = multer({ storage });


/**
 * GET /api/profile/search?q=nombre
 * Obtiene la usuarios por nombre (search) o por ID (perfil)
 */
router.get("/search", async (req, res) => {
  const { q } = req.query;

  if (!q) {
    return res.status(400).json({ error: "Missing query" });
  }

  try {
    // RAWG
    const rawgRes = await fetch(
      `https://api.rawg.io/api/games?key=${process.env.VITE_RAWG_KEY}&search=${q}&page_size=10`
    );

    const rawgData = await rawgRes.json();

    const games = rawgData.results.map((item: any) => ({
      type: "game",
      id: item.id,
      name: item.name,
      cover: item.background_image,
    }));

    // USERS
    const [rows] = await pool.query(
      `
      SELECT id, nickName, avatar
      FROM users
      WHERE nickName LIKE ?
      LIMIT 10
      `,
      [`%${q}%`]
    );

    const users = (rows as any[]).map((u) => ({
      type: "user",
      id: u.id,
      name: u.nickName,
      avatar: u.avatar,
      platforms: []
    }));

    res.json({ games, users });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Search failed" });
  }
});

/**
 * GET /api/profile/:user_id
 * Obtiene la información del usuario + wishlist
 */
router.get("/:user_id", async (req, res) => {
  const { user_id } = req.params;

  try {
    // =========================
    // DATOS DEL USUARIO
    // =========================
    const [users] = await pool.query(
      `
      SELECT 
        id,
        nickName,
        birthdate,
        email,
        role,
        description,
        avatar,
        created_at
      FROM users
      WHERE id = ?
      `,
      [user_id]
    );

    const user = (users as any[])[0];

    // Si no existe el usuario
    if (!user) {
      return res.status(404).json({
        error: "Usuario no encontrado"
      });
    }

    // =========================
    // WISHLIST
    // =========================
    const [wishlistRows] = await pool.query(
      `
      SELECT game_api_id
      FROM wishlist
      WHERE user_id = ?
      `,
      [user_id]
    );

    // Convertimos a array
    const wishlist = (wishlistRows as any[]).map(
      (row) => row.game_api_id
    );

    // =========================
    // RESPUESTA FINAL
    // =========================
    res.json({
      id: user.id,
      nickName: user.nickName,
      email: user.email,
      birthdate: user.birthdate,
      role: user.role,
      description: user.description,
      avatar: user.avatar,
      created_at: user.created_at,
      wishlist
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Error al obtener el perfil"
    });
  }
});

/**
 * EDIT /api/profile/:user_id
 * Editar usuario
 */
router.put("/:user_id", upload.single("avatar"), async (req, res) => {
  const { user_id } = req.params;
  const { nickName, birthdate, password, description, confirmPassword } = req.body;

  const avatar = req.file
    ? `http://localhost:3001/uploads/${req.file.filename}`
    : null;

  try {
    const [rows] = await pool.query<any[]>(
      "SELECT * FROM users WHERE id = ?",
      [user_id]
    );

    const user = rows[0];

    if (!user) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    const fields: string[] = [];
    const values: any[] = [];

    if (nickName) {
      fields.push("nickName = ?");
      values.push(nickName);
    }

    if (birthdate) {
      fields.push("birthdate = ?");
      values.push(birthdate);
    }

    if (description) {
      fields.push("description = ?");
      values.push(description);
    }

    if (avatar) {
      fields.push("avatar = ?");
      values.push(avatar);
    }

    if (password) {
      if (password !== confirmPassword) {
        return res.status(400).json({ error: "Passwords do not match" });
      }

      const hashed = await bcrypt.hash(password, 10);
      fields.push("password = ?");
      values.push(hashed);
    }

    if (fields.length === 0) {
      return res.status(400).json({ error: "No hay datos para actualizar" });
    }

    values.push(user_id);

    await pool.query(
      `UPDATE users SET ${fields.join(", ")} WHERE id = ?`,
      values
    );

    const [updated] = await pool.query<any[]>(
      "SELECT id, nickName, birthdate, email, role, description, avatar, created_at FROM users WHERE id = ?",
      [user_id]
    );

    res.json(updated[0]);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al actualizar perfil" });
  }
});



export default router;