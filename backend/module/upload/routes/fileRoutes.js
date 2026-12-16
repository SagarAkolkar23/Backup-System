import authenticate from "../../../middleware/authenticate";
import validate from "../../../middleware/validation";
import { getUploadSessionFolderId } from "../helpers/uploadSessionFolderId";
import {
  completeUpload,
  generatePartUrls,
  getDownloadUrl,
  initiateUpload,
} from "../controller/filesController";
import { generatePartUrlsSchema } from "../validation/generatePartUrlsSchema";
import { initiateUploadSchema } from "../validation/uploadFileSchema";
import express from "express";
import { getFileParentFolderId } from "../helpers/getFileParentFolderId";

const router = express.Router();

router.post(
  "/multipart/initiate",
  authenticate,
  authorize("item:create", (req) => req.body.folderId),
  validate(initiateUploadSchema),
  initiateUpload,
);

router.post(
  "/multipart/parts",
  authenticate,
  validateRequest(generatePartUrlsSchema),
  authorize("item:create", getUploadSessionFolderId),
  generatePartUrls,
);

router.post("/multipart/complete", authenticate, completeUpload);

router.get(
  "/:itemId/download-url",
  authenticate,
  authorize("item:download", getFileParentFolderId),
  getDownloadUrl,
);

export default router;
