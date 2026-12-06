import express from "express";
import { createFolder, getFolders, initializeRootFolder, renameFolder } from "../controller/foldersController";
import authenticate from "../../../middleware/authenticate";
import validate from "../../../middleware/validation";
import { createFolderSchema } from "../validation/createFolderSchema";
import { updateFolderSchema } from "../validation/updateFolderSchema";

const router = express.Router();

router.post(
  "/root/:userId",
  authenticate,
  initializeRootFolder,
);

router.post("/", authenticate, validate(createFolderSchema), createFolder);

router.get("/:parentId?", authenticate, getFolders);

router.patch("/:folderId", authenticate, validate(updateFolderSchema), renameFolder);


export default router;
