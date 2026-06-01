import { Router } from "express";
import { pool } from "../db.js";

const router = Router();


/**
 * STATUS FOLLOW
 * GET /api/followers/status/:user_id
 */
router.get("/status/:user_id", async (req, res) => {
  const { user_id } = req.params;
  const { viewer } = req.query;

  try {
    // si lo sigue o no
    const [followRows] = await pool.query(
      `
      SELECT COUNT(*) AS count
      FROM followers
      WHERE follower_id = ? AND following_id = ?
      `,
      [viewer, user_id]
    );

    // followers count
    const [followersRows] = await pool.query(
      `
      SELECT COUNT(*) AS count
      FROM followers
      WHERE following_id = ?
      `,
      [user_id]
    );

    // following count
    const [followingRows] = await pool.query(
      `
      SELECT COUNT(*) AS count
      FROM followers
      WHERE follower_id = ?
      `,
      [user_id]
    );

    res.json({
      isFollowing: (followRows as any[])[0].count > 0,
      followersCount: (followersRows as any[])[0].count,
      followingCount: (followingRows as any[])[0].count,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error obteniendo status follow" });
  }
});


/**
 * FOLLOW USER
 * POST /api/followers
 */
router.post("/", async (req, res) => {
  const { follower_id, following_id } = req.body;

  if (follower_id === following_id) {
    return res.status(400).json({ error: "No puedes seguirte a ti mismo" });
  }

  try {
    await pool.query(
      `
      INSERT INTO followers (follower_id, following_id)
      VALUES (?, ?)
      `,
      [follower_id, following_id]
    );

    res.json({ success: true });
  } catch (error: any) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Ya sigues a este usuario" });
    }

    console.error(error);
    res.status(500).json({ error: "Error al seguir usuario" });
  }
});

/**
 * UNFOLLOW USER
 * DELETE /api/followers
 */
router.delete("/", async (req, res) => {
  const { follower_id, following_id } = req.body;

  try {
    await pool.query(
      `
      DELETE FROM followers
      WHERE follower_id = ? AND following_id = ?
      `,
      [follower_id, following_id]
    );

    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al dejar de seguir" });
  }
});

/**
 * COUNT FOLLOWERS (personas que me siguen)
 * GET /api/followers/followers/:user_id
 */
router.get("/followers/:user_id", async (req, res) => {
  const { user_id } = req.params;

  try {
    const [rows] = await pool.query(
      `
      SELECT COUNT(*) AS count
      FROM followers
      WHERE following_id = ?
      `,
      [user_id]
    );

    res.json({ count: (rows as any[])[0].count });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al contar seguidores" });
  }
});

/**
 * COUNT FOLLOWING (a cuántos sigo)
 * GET /api/followers/following/:user_id
 */
router.get("/following/:user_id", async (req, res) => {
  const { user_id } = req.params;

  try {
    const [rows] = await pool.query(
      `
      SELECT COUNT(*) AS count
      FROM followers
      WHERE follower_id = ?
      `,
      [user_id]
    );

    res.json({ count: (rows as any[])[0].count });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al contar seguidos" });
  }
});

/**
 * GET FOLLOWERS LIST
 * GET /api/followers/list/followers/:user_id
 */
router.get("/list/followers/:user_id", async (req, res) => {
  const { user_id } = req.params;

  try {
    const [rows] = await pool.query(
      `
      SELECT u.id, u.nickName, u.avatar
      FROM followers f
      JOIN users u ON u.id = f.follower_id
      WHERE f.following_id = ?
      `,
      [user_id]
    );

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error obteniendo followers list" });
  }
});

/**
 * GET FOLLOWING LIST
 * GET /api/followers/list/following/:user_id
 */
router.get("/list/following/:user_id", async (req, res) => {
  const { user_id } = req.params;

  try {
    const [rows] = await pool.query(
      `
      SELECT u.id, u.nickName, u.avatar
      FROM followers f
      JOIN users u ON u.id = f.following_id
      WHERE f.follower_id = ?
      `,
      [user_id]
    );

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error obteniendo following list" });
  }
});

/**
 * SOCIAL ACTIVITY SIMPLE
 * GET /api/followers/social-activity/:user_id
 */
router.get("/social-activity/:user_id", async (req, res) => {
  const user_id = Number(req.params.user_id);

  if (!user_id) {
    return res.status(400).json({ error: "Invalid user_id" });
  }

  try {
    const [rows] = await pool.query(
      `
      SELECT
        f.follower_id,
        f.following_id,
        f.created_at,

        uf.nickName AS follower_name,
        uf.avatar AS follower_avatar,

        ut.nickName AS following_name,
        ut.avatar AS following_avatar,

        CASE
          WHEN f.following_id = ? THEN 'followed_you'
          WHEN f.follower_id = ? THEN 'you_followed'
        END AS type,

        CASE
          WHEN f.following_id = ?
            THEN CONCAT(uf.nickName, ' te ha seguido')
          WHEN f.follower_id = ?
            THEN CONCAT('Sigues a ', ut.nickName)
        END AS text

      FROM followers f

      LEFT JOIN users uf ON uf.id = f.follower_id
      LEFT JOIN users ut ON ut.id = f.following_id

      WHERE f.following_id = ?
         OR f.follower_id = ?

      ORDER BY f.created_at DESC
      LIMIT 30
      `,
      [
        user_id, // type
        user_id, // type
        user_id, // text
        user_id, // text
        user_id, // WHERE
        user_id  // WHERE
      ]
    );

    res.json(rows);
  } catch (error) {
    console.error("SOCIAL ACTIVITY ERROR:", error);
  }
});

export default router;