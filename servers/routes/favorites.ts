import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

/**
 * POST /api/favorites
 * Añadir juego a favoritos (máx 1 por combinación user + game)
 */
router.post("/", async (req, res) => {
  const { user_id, game_api_id } = req.body;

  if (!user_id || !game_api_id) {
    return res.status(400).json({
      error: "Faltan datos obligatorios (user_id, game_api_id)"
    });
  }

  try {
    const [result] = await pool.query(
      "INSERT INTO favorites (user_id, game_api_id) VALUES (?, ?)",
      [user_id, game_api_id]
    );

    res.status(201).json({
      message: "✅ Juego añadido a favoritos",
      id: (result as any).insertId
    });

  } catch (error: any) {
    console.error(error);

    // duplicado por UNIQUE (user_id + game_api_id)
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        error: "Este juego ya está en favoritos"
      });
    }

    res.status(500).json({
      error: "❌ Error al añadir favorito"
    });
  }
});


/**
 * DELETE /api/favorites
 * Eliminar juego de favoritos
 */
router.delete("/", async (req, res) => {
  const { user_id, game_api_id } = req.body;

  if (!user_id || !game_api_id) {
    return res.status(400).json({
      error: "Faltan datos obligatorios"
    });
  }

  try {
    const [result] = await pool.query(
      "DELETE FROM favorites WHERE user_id = ? AND game_api_id = ?",
      [user_id, game_api_id]
    );

    if ((result as any).affectedRows === 0) {
      return res.status(404).json({
        error: "Favorito no encontrado"
      });
    }

    res.json({
      message: "✅ Juego eliminado de favoritos"
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "❌ Error al eliminar favorito"
    });
  }
});


/**
 * GET /api/favorites/:user_id
 * Obtener juegos favoritos de un usuario
 */
router.get("/:user_id", async (req, res) => {
  const { user_id } = req.params;

  try {
    const [rows] = await pool.query(
      `
      SELECT 
        game_api_id,
        added_at
      FROM favorites
      WHERE user_id = ?
      ORDER BY added_at DESC
      `,
      [user_id]
    );

    res.json(rows);

  } catch (err) {
    console.error(err);

    res.status(500).json({
      error: "Error fetching favorites"
    });
  }
});

export default router;