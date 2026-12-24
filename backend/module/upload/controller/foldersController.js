import { pool } from "../../../config/db.js";
import { getFolderAccess } from "../../../services/permissionService.js";
import { getRootFolderS3ItemNames } from "./filesController.js";

export const initializeRootFolder = async (req, res) => {
  try {
    const authUserId = req.user.id;
    const requestedUserId = req.params.userId;

    if (requestedUserId && requestedUserId !== authUserId) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to initialize this root folder",
      });
    }

    const existing = await pool.query(
      `SELECT id, name, parent_id, user_id,
              created_by, type, created_at, updated_at
       FROM items
       WHERE user_id = $1
         AND parent_id IS NULL
         AND name = 'ROOT'
         AND type = 'folder'
         AND is_deleted = FALSE
       LIMIT 1`,
      [authUserId],
    );

    if (existing.rowCount > 0) {
      return res.status(200).json({
        success: true,
        message: "Root folder already exists",
        data: existing.rows[0],
      });
    }

    const result = await pool.query(
      `INSERT INTO items (
         user_id,
         created_by,
         parent_id,
         name,
         type
       )
       VALUES ($1, $1, NULL, 'ROOT', 'folder')
       RETURNING id, name, parent_id, user_id,
                 created_by, type, created_at, updated_at`,
      [authUserId],
    );

    return res.status(201).json({
      success: true,
      message: "Root folder initialized successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Initialize root folder error:", error);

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

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 255 ||
      !parentId
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid folder name and parent folder are required",
      });
    }

    const parentFolder = await pool.query(
      `SELECT id
       FROM items
       WHERE id = $1
         AND user_id = $2
         AND type = 'folder'
         AND is_deleted = FALSE`,
      [parentId, userId],
    );

    if (parentFolder.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Parent folder not found",
      });
    }

    const result = await pool.query(
      `INSERT INTO items (
         user_id,
         created_by,
         parent_id,
         name,
         type
       )
       VALUES ($1, $2, $3, $4, 'folder')
       RETURNING id, name, parent_id, user_id,
                 created_by, type, created_at, updated_at`,
      [userId, userId, parentId, name.trim()],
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
        message: "An item with this name already exists",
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

    if (!parentId || parentId === "null") {
      const result = await pool.query(
        `SELECT id, name, parent_id, user_id,
                created_by, type, created_at, updated_at
         FROM items
         WHERE user_id = $1
           AND parent_id IS NULL
           AND name = 'ROOT'
           AND type = 'folder'
           AND is_deleted = FALSE
         LIMIT 1`,
        [userId],
      );

      return res.status(200).json({
        success: true,
        data: result.rows,
        files: [],
      });
    }

    const { rootFolderId, ownerId } = await getFolderAccess(parentId, userId);

    const [foldersResult, rootS3Files] = await Promise.all([
      pool.query(
        `SELECT id, name, parent_id, user_id,
                created_by, type, created_at, updated_at
         FROM items
         WHERE user_id = $1
           AND parent_id = $2
           AND type = 'folder'
           AND is_deleted = FALSE
         ORDER BY name ASC`,
        [ownerId, parentId],
      ),
      getRootFolderS3ItemNames({ rootFolderId, userId: ownerId }),
    ]);

    const folderS3Files = rootS3Files.filter(
      (file) => file.parent_id === parentId,
    );

    return res.status(200).json({
      success: true,
      data: foldersResult.rows,
      files: folderS3Files,
    });
  } catch (error) {
    if (error.statusCode === 403 || error.statusCode === 404) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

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

    const { name } = req.body.data ?? req.body;

    if (typeof name !== "string" || !name.trim() || name.trim().length > 255) {
      return res.status(400).json({
        success: false,
        message: "Valid folder name is required",
      });
    }

    const existingFolder = await pool.query(
      `SELECT id, parent_id
       FROM items
       WHERE id = $1
         AND user_id = $2
         AND type = 'folder'
         AND is_deleted = FALSE`,
      [folderId, userId],
    );

    if (existingFolder.rowCount === 0) {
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
      `UPDATE items
       SET name = $1,
           updated_at = NOW()
       WHERE id = $2
         AND user_id = $3
         AND type = 'folder'
         AND is_deleted = FALSE
       RETURNING id, name, parent_id, user_id,
                 created_by, type, created_at, updated_at`,
      [name.trim(), folderId, userId],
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
        message: "An item with this name already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const softDeleteFolder = async (req, res) => {
  let client;

  try {
    const { folderId } = req.params;
    const userId = req.user.id;

    client = await pool.connect();

    await client.query("BEGIN");

    const folderResult = await client.query(
      `SELECT id, parent_id, name, is_deleted
       FROM items
       WHERE id = $1
         AND user_id = $2
         AND type = 'folder'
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

    if (folder.parent_id === null && folder.name === "ROOT") {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Root folder cannot be deleted",
      });
    }

    if (folder.is_deleted) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Folder is already in Trash",
      });
    }

    const result = await client.query(
      `WITH RECURSIVE item_tree AS (

        -- Requested folder
        SELECT id, type
        FROM items
        WHERE id = $1
          AND user_id = $2
          AND type = 'folder'
          AND is_deleted = FALSE

        UNION

        -- All descendants
        SELECT i.id, i.type
        FROM items i
        INNER JOIN item_tree it
          ON i.parent_id = it.id
        WHERE i.user_id = $2
          AND i.is_deleted = FALSE
          AND it.type = 'folder'
      ),

      deleted_items AS (
        UPDATE items
        SET is_deleted = TRUE,
            updated_at = NOW()
        WHERE user_id = $2
          AND id IN (
            SELECT id FROM item_tree
          )
          AND is_deleted = FALSE
        RETURNING id, type
      )

      SELECT
        COUNT(*) FILTER (
          WHERE type = 'folder'
        ) AS folders_deleted,

        COUNT(*) FILTER (
          WHERE type = 'file'
        ) AS files_deleted

      FROM deleted_items`,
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
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Soft delete folder error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to move folder to Trash",
    });
  } finally {
    client?.release();
  }
};

export const moveFolder = async (req, res) => {
  try {
    const { folderId } = req.params;
    const { targetParentId } = req.body;
    const userId = req.user.id;

    if (!targetParentId) {
      return res.status(400).json({
        success: false,
        message: "Target parent folder is required",
      });
    }

    if (folderId === targetParentId) {
      return res.status(400).json({
        success: false,
        message: "Cannot move a folder into itself",
      });
    }

    const folderResult = await pool.query(
      `SELECT id, parent_id, name
       FROM items
       WHERE id = $1
         AND user_id = $2
         AND type = 'folder'
         AND is_deleted = FALSE`,
      [folderId, userId],
    );

    if (folderResult.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Folder not found",
      });
    }

    if (folderResult.rows[0].parent_id === null) {
      return res.status(403).json({
        success: false,
        message: "Root folder cannot be moved",
      });
    }

    const targetResult = await pool.query(
      `SELECT id
       FROM items
       WHERE id = $1
         AND user_id = $2
         AND type = 'folder'
         AND is_deleted = FALSE`,
      [targetParentId, userId],
    );

    if (targetResult.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Destination folder not found",
      });
    }

    const descendantCheck = await pool.query(
      `WITH RECURSIVE descendants AS (
         SELECT id
         FROM items
         WHERE id = $1
           AND user_id = $2
           AND type = 'folder'
           AND is_deleted = FALSE
         UNION ALL
         SELECT i.id
         FROM items i
         INNER JOIN descendants d ON i.parent_id = d.id
         WHERE i.user_id = $2
           AND i.type = 'folder'
           AND i.is_deleted = FALSE
       )
       SELECT 1 FROM descendants WHERE id = $3 LIMIT 1`,
      [folderId, userId, targetParentId],
    );

    if (descendantCheck.rowCount > 0) {
      return res.status(400).json({
        success: false,
        message: "Cannot move a folder into its own subfolder",
      });
    }

    const updated = await pool.query(
      `UPDATE items
       SET parent_id = $1,
           updated_at = NOW()
       WHERE id = $2
         AND user_id = $3
         AND type = 'folder'
         AND is_deleted = FALSE
       RETURNING id, name, parent_id, user_id,
                 created_by, type, created_at, updated_at`,
      [targetParentId, folderId, userId],
    );

    return res.status(200).json({
      success: true,
      message: "Folder moved successfully",
      data: updated.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "A folder with this name already exists in the destination",
      });
    }

    console.error("Move folder error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to move folder",
    });
  }
};

export const copyFolder = async (req, res) => {
  let client;

  try {
    const { folderId } = req.params;
    const { targetParentId } = req.body;
    const userId = req.user.id;

    if (!targetParentId) {
      return res.status(400).json({
        success: false,
        message: "Target parent folder is required",
      });
    }

    client = await pool.connect();
    await client.query("BEGIN");

    const sourceResult = await client.query(
      `SELECT id, parent_id, name
       FROM items
       WHERE id = $1
         AND user_id = $2
         AND type = 'folder'
         AND is_deleted = FALSE`,
      [folderId, userId],
    );

    if (sourceResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Source folder not found",
      });
    }

    if (sourceResult.rows[0].parent_id === null) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        success: false,
        message: "Root folder cannot be copied",
      });
    }

    const targetResult = await client.query(
      `SELECT id
       FROM items
       WHERE id = $1
         AND user_id = $2
         AND type = 'folder'
         AND is_deleted = FALSE`,
      [targetParentId, userId],
    );

    if (targetResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Destination folder not found",
      });
    }

    const descendantCheck = await client.query(
      `WITH RECURSIVE descendants AS (
         SELECT id
         FROM items
         WHERE id = $1
           AND user_id = $2
           AND type = 'folder'
           AND is_deleted = FALSE
         UNION ALL
         SELECT i.id
         FROM items i
         INNER JOIN descendants d ON i.parent_id = d.id
         WHERE i.user_id = $2
           AND i.type = 'folder'
           AND i.is_deleted = FALSE
       )
       SELECT 1 FROM descendants WHERE id = $3 LIMIT 1`,
      [folderId, userId, targetParentId],
    );

    if (descendantCheck.rowCount > 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Cannot copy a folder into itself or its subfolder",
      });
    }

    const subtreeResult = await client.query(
      `WITH RECURSIVE subtree AS (
         SELECT id, parent_id, name, 0 AS depth
         FROM items
         WHERE id = $1
           AND user_id = $2
           AND type = 'folder'
           AND is_deleted = FALSE
         UNION ALL
         SELECT i.id, i.parent_id, i.name, s.depth + 1
         FROM items i
         INNER JOIN subtree s ON i.parent_id = s.id
         WHERE i.user_id = $2
           AND i.type = 'folder'
           AND i.is_deleted = FALSE
       )
       SELECT id, parent_id, name, depth
       FROM subtree
       ORDER BY depth ASC, name ASC`,
      [folderId, userId],
    );

    const idMap = new Map();
    let rootCopy = null;

    for (const node of subtreeResult.rows) {
      const parentId =
        node.depth === 0 ? targetParentId : idMap.get(node.parent_id);

      let copyName = node.name;
      if (node.depth === 0 && sourceResult.rows[0].parent_id === targetParentId) {
        copyName = `${node.name} - Copy`;
      }

      const inserted = await client.query(
        `INSERT INTO items (
           user_id,
           created_by,
           parent_id,
           name,
           type
         )
         VALUES ($1, $1, $2, $3, 'folder')
         RETURNING id, name, parent_id, user_id,
                   created_by, type, created_at, updated_at`,
        [userId, parentId, copyName],
      );

      const newNode = inserted.rows[0];
      idMap.set(node.id, newNode.id);
      if (node.depth === 0) {
        rootCopy = newNode;
      }
    }

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Folder copied successfully",
      data: rootCopy,
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "A folder with this name already exists in the destination",
      });
    }

    console.error("Copy folder error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to copy folder",
    });
  } finally {
    client?.release();
  }
};
