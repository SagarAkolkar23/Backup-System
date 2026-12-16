import { randomUUID } from "node:crypto";

import { getUploadConfig } from "../../../config/s3Upload.js";
import {
  abortMultipartUpload,
  completeMultipartUpload,
  createMultipartUpload,
  getObjectMetadata,
  getSignedDownloadUrl,
  getSignedPartUrl,
  listAllUploadedParts,
} from "../../../services/s3Service.js";
import { pool } from "../../../config/db.js";

export const initiateUpload = async (req, res) => {
  let client;
  let s3UploadId;
  let s3Key;
  let transactionStarted = false;

  try {
    const currentUserId = req.user.id;

    const { folderId, fileName, fileSize, mimeType } = req.body;

    // Permission information resolved by authorization middleware.
    const { ownerId, rootFolderId, role } = req.folderAccess;

    const { partSize, totalParts } = getUploadConfig(fileSize);

    const itemId = randomUUID();
    const uploadSessionId = randomUUID();

    s3Key = `users/${ownerId}/files/${itemId}`;

    client = await pool.connect();

    // 1. Initiate multipart upload in S3.
    s3UploadId = await createMultipartUpload({
      key: s3Key,
      mimeType,
      itemId,
      ownerId,
    });

    if (!s3UploadId) {
      throw new Error("Failed to initiate S3 multipart upload");
    }

    // 2. Begin database transaction.
    await client.query("BEGIN");
    transactionStarted = true;

    // 3. Lock owner's root folder.
    const rootResult = await client.query(
      `
      SELECT id
      FROM items
      WHERE id = $1
        AND user_id = $2
        AND parent_id IS NULL
        AND type = 'folder'
        AND is_deleted = FALSE
      FOR UPDATE
      `,
      [rootFolderId, ownerId],
    );

    if (rootResult.rowCount === 0) {
      const error = new Error("Owner root folder not found");
      error.statusCode = 404;
      throw error;
    }

    // 4. Verify the destination folder still exists and is active.
    const folderResult = await client.query(
      `
      SELECT id
      FROM items
      WHERE id = $1
        AND user_id = $2
        AND type = 'folder'
        AND is_deleted = FALSE
      FOR UPDATE
      `,
      [folderId, ownerId],
    );

    if (folderResult.rowCount === 0) {
      const error = new Error("Destination folder no longer exists");
      error.statusCode = 404;
      throw error;
    }

    // 5. Insert file into unified items table.
    await client.query(
      `
      INSERT INTO items (
        id,
        user_id,
        created_by,
        parent_id,
        name,
        type,
        s3_key,
        size,
        mime_type,
        upload_status,
        is_deleted
      )
      VALUES (
        $1, $2, $3, $4, $5,
        'file', $6, $7, $8, 'uploading', FALSE
      )
      `,
      [
        itemId,
        ownerId,
        currentUserId,
        folderId,
        fileName,
        s3Key,
        fileSize,
        mimeType || "application/octet-stream",
      ],
    );

    // 6. Create multipart upload session.
    await client.query(
      `
      INSERT INTO upload_sessions (
        id,
        item_id,
        user_id,
        s3_upload_id,
        s3_key,
        part_size,
        total_parts,
        status,
        expires_at
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        'uploading',
        NOW() + INTERVAL '7 days'
      )
      `,
      [
        uploadSessionId,
        itemId,
        currentUserId,
        s3UploadId,
        s3Key,
        partSize,
        totalParts,
      ],
    );

    // 7. Commit transaction.
    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(201).json({
      success: true,
      message: "Upload initiated successfully",
      data: {
        itemId,
        uploadSessionId,
        fileName,
        fileSize,
        mimeType: mimeType || "application/octet-stream",
        partSize,
        totalParts,
        status: "uploading",
      },
    });
  } catch (error) {
    if (transactionStarted && client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Rollback failed:", rollbackError);
      }
    }

    if (s3UploadId && s3Key) {
      try {
        await abortMultipartUpload({
          key: s3Key,
          uploadId: s3UploadId,
        });
      } catch (abortError) {
        console.error("S3 abort failed:", abortError);
      }
    }

    console.error("Initiate upload error:", error);

    if (error.statusCode === 403 || error.statusCode === 404) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "An item with this name already exists in this folder",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to initiate upload",
    });
  } finally {
    client?.release();
  }
};

export const generatePartUrls = async (req, res) => {
  try {
    const currentUserId = req.user.id;

    const { uploadSessionId, partNumbers } = req.body;

    const sessionResult = await pool.query(
      `
            SELECT
                us.id,
                us.item_id,
                us.user_id,
                us.s3_upload_id,
                us.s3_key,
                us.total_parts,
                us.status,
                us.expires_at,
                i.parent_id,
                i.upload_status,
                i.is_deleted
            FROM upload_sessions us
            INNER JOIN items i
                ON i.id = us.item_id
            WHERE us.id = $1
              AND us.user_id = $2
            `,
      [uploadSessionId, currentUserId],
    );

    if (sessionResult.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Upload session not found",
      });
    }

    const session = sessionResult.rows[0];

    if (
      session.status !== "uploading" ||
      session.upload_status !== "uploading" ||
      session.is_deleted ||
      new Date(session.expires_at) <= new Date()
    ) {
      return res.status(409).json({
        success: false,
        message: "Upload session is no longer active",
      });
    }

    const invalidParts = partNumbers.filter(
      (partNumber) => partNumber > session.total_parts,
    );

    if (invalidParts.length > 0) {
      return res.status(400).json({
        success: false,
        message: "One or more part numbers are invalid",
        invalidParts,
      });
    }

    const parts = await Promise.all(
      partNumbers.map(async (partNumber) => {
        const url = await getSignedPartUrl({
          key: session.s3_key,
          uploadId: session.s3_upload_id,
          partNumber,
        });

        return {
          partNumber,
          url,
        };
      }),
    );

    return res.status(200).json({
      success: true,
      message: "Presigned URLs generated successfully",
      data: {
        uploadSessionId,
        parts,
      },
    });
  } catch (error) {
    console.error("Generate part URLs error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate upload URLs",
    });
  }
};

export const completeUpload = async (req, res) => {
  const client = await pool.connect();

  let session;

  try {
    const currentUserId = req.user.id;
    const { uploadSessionId } = req.body;
    if (!uploadSessionId) {
      return res.status(401).json({
        success: false,
        message: "Session Id required",
      });
    }

    await client.query("BEGIN");

    const result = await client.query(
      `
            SELECT
                us.id,
                us.item_id,
                us.s3_upload_id,
                us.s3_key,
                us.total_parts,
                us.status,
                us.expires_at,
                i.size,
                i.upload_status
            FROM upload_sessions us
            INNER JOIN items i ON i.id = us.item_id
            WHERE us.id = $1
              AND us.user_id = $2
              AND i.is_deleted = FALSE
            FOR UPDATE OF us, i
            `,
      [uploadSessionId, currentUserId],
    );

    if (result.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Upload session not found",
      });
    }

    session = result.rows[0];

    if (
      session.status !== "uploading" ||
      session.upload_status !== "uploading" ||
      new Date(session.expires_at) <= new Date()
    ) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message: "Upload session is not active",
      });
    }

    await client.query(
      `
            UPDATE upload_sessions
            SET status = 'completing'
            WHERE id = $1
            `,
      [uploadSessionId],
    );

    await client.query("COMMIT");

    const uploadedParts = await listAllUploadedParts({
      key: session.s3_key,
      uploadId: session.s3_upload_id,
    });

    const sortedParts = uploadedParts.sort(
      (a, b) => a.PartNumber - b.PartNumber,
    );

    const isComplete =
      sortedParts.length === session.total_parts &&
      sortedParts.every((part, index) => part.PartNumber === index + 1);

    if (!isComplete) {
      await pool.query(
        `
                UPDATE upload_sessions
                SET status = 'uploading'
                WHERE id = $1
                  AND status = 'completing'
                `,
        [uploadSessionId],
      );

      return res.status(400).json({
        success: false,
        message: "Some file parts are missing",
        uploadedParts: sortedParts.length,
        expectedParts: session.total_parts,
      });
    }

    await completeMultipartUpload({
      key: session.s3_key,
      uploadId: session.s3_upload_id,
      parts: sortedParts.map((part) => ({
        PartNumber: part.PartNumber,
        ETag: part.ETag,
      })),
    });

    const objectMetadata = await getObjectMetadata(session.s3_key);

    if (Number(objectMetadata.ContentLength) !== Number(session.size)) {
      throw new Error("Uploaded object size does not match expected size");
    }

    await pool.query(
      `
            UPDATE items
            SET upload_status = 'available',
                updated_at = NOW()
            WHERE id = $1
              AND type = 'file'
              AND upload_status = 'uploading'
            `,
      [session.item_id],
    );

    await pool.query(
      `
            UPDATE upload_sessions
            SET status = 'completed'
            WHERE id = $1
              AND status = 'completing'
            `,
      [uploadSessionId],
    );

    return res.status(200).json({
      success: true,
      message: "File uploaded successfully",
      data: {
        itemId: session.item_id,
        uploadSessionId,
        fileSize: objectMetadata.ContentLength,
        status: "available",
      },
    });
  } catch (error) {
    console.error("Complete upload error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to complete file upload",
    });
  } finally {
    client.release();
  }
};


export const getDownloadUrl = async (req, res) => {
  try {
    const { itemId } = req.params;

    const result = await pool.query(
      `
            SELECT
                id,
                name,
                s3_key,
                size,
                mime_type
            FROM items
            WHERE id = $1
              AND type = 'file'
              AND is_deleted = FALSE
              AND upload_status = 'available'
            `,
      [itemId],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "File not found",
      });
    }

    const file = result.rows[0];

    const url = await getSignedDownloadUrl({
      key: file.s3_key,
      fileName: file.name,
      mimeType: file.mime_type,
    });

    return res.status(200).json({
      success: true,
      data: {
        itemId: file.id,
        fileName: file.name,
        fileSize: file.size,
        downloadUrl: url,
        expiresIn: 300,
      },
    });
  } catch (error) {
    console.error("Get download URL error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate download URL",
    });
  }
};