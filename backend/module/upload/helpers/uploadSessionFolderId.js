import { pool } from "../../../config/db.js";

export const getUploadSessionFolderId = async (req) => {
  const result = await pool.query(
    `
        SELECT i.parent_id AS folder_id
        FROM upload_sessions us
        INNER JOIN items i
            ON i.id = us.item_id
        WHERE us.id = $1
          AND us.user_id = $2
          AND us.status = 'uploading'
          AND us.expires_at > NOW()
          AND i.type = 'file'
          AND i.upload_status = 'uploading'
          AND i.is_deleted = FALSE
        `,
    [req.body.uploadSessionId, req.user.id],
  );

  if (result.rowCount === 0) {
    const error = new Error("Upload session not found or expired");
    error.statusCode = 404;
    throw error;
  }

  return result.rows[0].folder_id;
};
