import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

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

export default router;