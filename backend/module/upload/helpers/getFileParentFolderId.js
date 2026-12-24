import { pool } from "../../../config/db.js";

export const getFileParentFolderId = async (req) => {
  const result = await pool.query(
    `
        SELECT parent_id
        FROM items
        WHERE id = $1
          AND type = 'file'
          AND is_deleted = FALSE
          AND upload_status = 'available'
        `,
    [req.params.itemId],
  );

  if (result.rowCount === 0) {
    const error = new Error("File not found");
    error.statusCode = 404;
    throw error;
  }

  return result.rows[0].parent_id;
};
