import express from "express";
import { z } from "zod";
import authenticate from "../../../middleware/authenticate.js";
import validate from "../../../middleware/validation.js";
import { authorize } from "../../../middleware/authorization.js";
import { getUploadSessionFolderId } from "../helpers/uploadSessionFolderId.js";
import { getFileParentFolderId } from "../helpers/getFileParentFolderId.js";
import {
  cancelUpload,
  completeUpload,
  generatePartUrls,
  getDownloadUrl,
  getFilesInFolder,
  initiateUpload,
} from "../controller/filesController.js";
import { generatePartUrlsSchema } from "../validation/generatePartUrlsSchema.js";
import {
  cancelUploadSchema,
  completeUploadSchema,
  initiateUploadSchema,
} from "../validation/uploadFileSchema.js";

const router = express.Router();

const uuidSchema = z.string().uuid();

const validateUuidParam = (paramName) => (req, res, next) => {
  const result = uuidSchema.safeParse(req.params[paramName]);
  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: `Invalid ${paramName}`,
    });
  }
  return next();
};

router.post(
  "/multipart/initiate",
  authenticate,
  validate(initiateUploadSchema),
  authorize("item:create", (req) => req.body.folderId),
  initiateUpload,
);

router.post(
  "/multipart/parts",
  authenticate,
  validate(generatePartUrlsSchema),
  authorize("item:create", getUploadSessionFolderId),
  generatePartUrls,
);

router.post(
  "/multipart/complete",
  authenticate,
  validate(completeUploadSchema),
  completeUpload,
);

router.post(
  "/multipart/cancel",
  authenticate,
  validate(cancelUploadSchema),
  cancelUpload,
);

router.get(
  "/folder/:folderId",
  authenticate,
  validateUuidParam("folderId"),
  authorize("item:read", (req) => req.params.folderId),
  getFilesInFolder,
);

router.get(
  "/:itemId/download-url",
  authenticate,
  validateUuidParam("itemId"),
  authorize("item:download", getFileParentFolderId),
  getDownloadUrl,
);

export default router;
