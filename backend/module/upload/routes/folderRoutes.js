import express from "express";
import {
  copyFolder,
  createFolder,
  getFolders,
  initializeRootFolder,
  moveFolder,
  renameFolder,
  softDeleteFolder,
} from "../controller/foldersController.js";
import authenticate from "../../../middleware/authenticate.js";
import validate from "../../../middleware/validation.js";
import { createFolderSchema } from "../validation/createFolderSchema.js";
import { updateFolderSchema } from "../validation/updateFolderSchema.js";

const router = express.Router();

router.post("/root/:userId", authenticate, initializeRootFolder);

router.post("/", authenticate, validate(createFolderSchema), createFolder);

router.get("/", authenticate, getFolders);

router.get("/:parentId", authenticate, getFolders);

router.patch(
  "/:folderId",
  authenticate,
  validate(updateFolderSchema),
  renameFolder,
);

router.patch("/:folderId/move", authenticate, moveFolder);

router.post("/:folderId/copy", authenticate, copyFolder);

router.delete("/:folderId", authenticate, softDeleteFolder);

export default router;
