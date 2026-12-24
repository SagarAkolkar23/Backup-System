import { pool } from "../config/db.js";

export const getFolderAccess = async (folderId, userId, db) => {
  const result = await pool.query(
    `
        WITH RECURSIVE ancestors AS (
            SELECT
                id,
                user_id,
                parent_id,
                type,
                is_deleted
            FROM items
            WHERE id = $1
              AND type = 'folder'
              AND is_deleted = FALSE

            UNION

            SELECT
                parent.id,
                parent.user_id,
                parent.parent_id,
                parent.type,
                parent.is_deleted
            FROM items parent
            INNER JOIN ancestors child
                ON child.parent_id = parent.id
            WHERE parent.type = 'folder'
              AND parent.is_deleted = FALSE
        )
        SELECT
            id AS root_folder_id,
            user_id AS owner_id
        FROM ancestors
        WHERE parent_id IS NULL
          AND type = 'folder'
        LIMIT 1
        `,
    [folderId],
  );

  if (result.rowCount === 0) {
    const error = new Error("Folder not found");
    error.statusCode = 404;
    throw error;
  }

  const root = result.rows[0];

  if (root.owner_id === userId) {
    return {
      rootFolderId: root.root_folder_id,
      ownerId: root.owner_id,
      role: "admin",
    };
  }

  const permissionResult = await pool.query(
    `
        SELECT role
        FROM root_folder_permissions
        WHERE root_folder_id = $1
          AND owner_id = $2
          AND shared_with_user_id = $3
        `,
    [root.root_folder_id, root.owner_id, userId],
  );

  if (permissionResult.rowCount === 0) {
    const error = new Error("You do not have access to this folder");
    error.statusCode = 403;
    throw error;
  }

  return {
    rootFolderId: root.root_folder_id,
    ownerId: root.owner_id,
    role: permissionResult.rows[0].role,
  };
};
