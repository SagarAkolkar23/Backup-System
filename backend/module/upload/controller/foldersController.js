import { pool } from "../../../config/db";

export const initializeRootFolder = async (req, res, next) => {
  try {
    const { userId } = req.user.id;

    const existingRoot = await pool.query(
      `SELECT id, name, parent_id, created_at
       FROM folders
       WHERE owner_id = $1`,
      [userId],
    );

    if (existingRoot.rows.length > 0) {
      return res.status(200).json({
        success: true,
        message: "Storage already initialized.",
        folder: existingRoot.rows[0],
      });
    }

    const result = await pool.query(
      `INSERT INTO folders (user_id, name, parent_id)
       VALUES ($1, $2, NULL)
       ON CONFLICT (user_id) WHERE parent_id IS NULL
       DO NOTHING
       RETURNING id, name, parent_id, created_at`,
      [userId, "My Storage"],
    );

    if (result.rows.length === 0) {
      const root = await pool.query(
        `SELECT id, name, parent_id, created_at
         FROM folders
         WHERE owner_id = $1
           AND parent_id IS NULL`,
        [userId],
      );

      return res.status(200).json({
        success: true,
        message: "Storage already initialized.",
        data: root.rows[0],
      });
    }

    return res.status(201).json({
      success: true,
      message: "Root folder created successfully.",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Create folder error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const createFolder = async (req, res) => {
  try {
    const { name, parentId } = req.body;
    const userId = req.user.id;
    const parentFolder = await pool.query(
      `SELECT id
             FROM folders
             WHERE id = $1
               AND user_id = $2`,
      [parentId, userId],
    );
    if (parentFolder.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Parent folder not found",
      });
    }

    const result = await pool.query(
      `INSERT INTO folders (name, parent_id, user_id)
             VALUES ($1, $2, $3)
             RETURNING id, name, parent_id, user_id, created_at`,
      [name.trim(), parentId, userId],
    );

    return res.status(201).json({
      success: true,
      message: "Folder created successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Create folder error:", error);
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "A folder with this name already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getFolders = async (req, res) => {
  try {
    const { parentId } = req.params;
    const userId = req.user.id;

    let result;

    if (!parentId || parentId === "null") {
      result = await pool.query(
        `SELECT id, name, parent_id, created_at, updated_at
                 FROM folders
                 WHERE user_id = $1
                   AND parent_id IS NULL
                 LIMIT 1`,
        [userId],
      );
    } else {
      result = await pool.query(
        `SELECT id, name, parent_id, created_at, updated_at
                 FROM folders
                 WHERE user_id = $1
                   AND parent_id = $2
                 ORDER BY name ASC`,
        [userId, parentId],
      );
    }

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Get folders error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const renameFolder = async (req, res) => {
  try {
    const { folderId } = req.params;
    const userId = req.user.id;

    const validation = req.body;

    const { name } = validation.data;

    const existingFolder = await pool.query(
      `SELECT id, parent_id
             FROM folders
             WHERE id = $1 AND user_id = $2`,
      [folderId, userId],
    );

    if (existingFolder.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Folder not found",
      });
    }

    if (existingFolder.rows[0].parent_id === null) {
      return res.status(403).json({
        success: false,
        message: "Root folder cannot be renamed",
      });
    }

    const result = await pool.query(
      `UPDATE folders
             SET name = $1,
                 updated_at = NOW()
             WHERE id = $2 AND user_id = $3
             RETURNING id, name, parent_id, created_at, updated_at`,
      [name, folderId, userId],
    );

    return res.status(200).json({
      success: true,
      message: "Folder renamed successfully",
      folder: result.rows[0],
    });
  } catch (error) {
    console.error("Rename folder error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "A folder with this name already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const softDeleteFolder = async (req, res) => {
  const client = await pool.connect();

  try {
    const { folderId } = req.params;
    const userId = req.user.id;

    await client.query("BEGIN");

    const folderResult = await client.query(
      `SELECT id, parent_id, deleted_at
             FROM folders
             WHERE id = $1
               AND user_id = $2
             FOR UPDATE`,
      [folderId, userId],
    );

    if (folderResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Folder not found",
      });
    }

    const folder = folderResult.rows[0];

    if (folder.parent_id === null) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Root folder cannot be deleted",
      });
    }

    if (folder.deleted_at !== null) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Folder is already in Trash",
      });
    }

    const result = await client.query(
      `WITH RECURSIVE folder_tree AS (
    -- Start with the requested folder
    SELECT id
    FROM folders
    WHERE id = $1
      AND user_id = $2

    UNION

    -- Find all descendants
    SELECT f.id
    FROM folders f
    INNER JOIN folder_tree ft
        ON f.parent_id = ft.id
    WHERE f.user_id = $2
),

deleted_files AS (
    UPDATE files
    SET is_deleted = TRUE
    WHERE user_id = $2
      AND folder_id IN (SELECT id FROM folder_tree)
      AND is_deleted = FALSE
    RETURNING id
),

deleted_folders AS (
    UPDATE folders
    SET is_deleted = TRUE,
        updated_at = NOW()
    WHERE user_id = $2
      AND id IN (SELECT id FROM folder_tree)
      AND is_deleted = FALSE
    RETURNING id
)

SELECT
    (SELECT COUNT(*) FROM deleted_folders) AS folders_deleted,
    (SELECT COUNT(*) FROM deleted_files) AS files_deleted;`,
      [folderId, userId],
    );

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "Folder moved to Trash successfully",
      data: {
        foldersDeleted: Number(result.rows[0].folders_deleted),
        filesDeleted: Number(result.rows[0].files_deleted),
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Soft delete folder error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to move folder to Trash",
    });
  } finally {
    client.release();
  }
};
