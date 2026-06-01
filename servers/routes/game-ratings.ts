import { Router } from "express";
import * as mysql from "mysql2/promise";
import { pool } from "../db.js";

const router = Router();

/**
 * POST /api/game-ratings
 * Guarda el rating y comentario de un juego
 */
router.post("/", async (req, res) => {
  const { user_id, game_api_id, rating, comment } = req.body;

  // Validaciones básicas
  if (!user_id || !game_api_id || rating === undefined) {
    return res.status(400).json({ error: "Faltan datos obligatorios" });
  }

  if (rating < 0 || rating > 100) {
    return res.status(400).json({ error: "El rating debe estar entre 0 y 100" });
  }

  try {
    const [result] = await pool.query(
      "INSERT INTO game_ratings (user_id, game_api_id, rating, comment) VALUES (?, ?, ?, ?)",
      [user_id, game_api_id, rating, comment || null]
    );

    res.status(201).json({
      message: "✅ Rating guardado",
      id: (result as any).insertId
    });
  } catch (error: any) {
    console.error(error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "El usuario ya calificó este juego" });
    }

    res.status(500).json({ error: "❌ Error al guardar rating" });
  }
});

 /**
 * GET /feed/:user_id
 * mostrar rankeados de seguidos
 */
router.get("/feed/:user_id", async (req, res) => {
  const { user_id } = req.params;

  try {
    const [rows] = await pool.query(
      `
      SELECT 
          gr.user_id,
          u.id,
          u.nickName,
          u.avatar,
          gr.game_api_id,
          gr.rating,
          gr.comment,
          gr.created_at
      FROM game_ratings gr
      JOIN followers f
          ON gr.user_id = f.following_id
      JOIN users u
          ON gr.user_id = u.id
      WHERE f.follower_id = ?
      ORDER BY gr.created_at DESC
      `,
      [user_id]
    );

    res.json({
      items: rows
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Error obteniendo feed"
    });
  }
});


/**
 * GET /api/game-ratings/:user_id
 * Obtiene todos los juegos rankeados por un usuario con estructura estandarizada
 */
router.get("/:user_id", async (req, res) => {
  const { user_id } = req.params;

  try {
    const [rows] = await pool.query(
      `
      SELECT 
        game_api_id,
        rating,
        comment,
        created_at
      FROM game_ratings
      WHERE user_id = ?
      ORDER BY created_at DESC
      `,
      [user_id]
    );

    // COUNT
    const [countRows] = await pool.query(
      `
      SELECT COUNT(*) AS count
      FROM game_ratings
      WHERE user_id = ?
      `,
      [user_id]
    );

    const ratedItems = (rows as any[]).map(r => ({
      gameId: r.game_api_id,
      rating: r.rating,
      comment: r.comment,
      created_at: r.created_at 
    }));

    res.json({
      count: (countRows as any[])[0].count,
      items: ratedItems
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al obtener ratings" });
  }
});

 /**
 * DELETE /api/game-ratings
 * Elimina un rating de un juego
 */
router.delete("/", async (req, res) => {
  const { user_id, game_api_id } = req.body;

  if (!user_id || !game_api_id) {
    return res.status(400).json({
      error: "Faltan datos obligatorios",
    });
  }

  try {
    const [result] = await pool.query(
      `
      DELETE FROM game_ratings
      WHERE user_id = ? AND game_api_id = ?
      `,
      [user_id, game_api_id]
    );

    if ((result as mysql.ResultSetHeader).affectedRows === 0) {
      return res.status(404).json({
        error: "Rating no encontrado",
      });
    }

    res.json({
      message: "✅ Rating eliminado",
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "❌ Error al eliminar rating",
    });
  }
});


export default router;
