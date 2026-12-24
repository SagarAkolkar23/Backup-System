import { ROLE_PERMISSIONS } from "../config/permissions.js";
import { getFolderAccess } from "../services/permissionService.js";

export const authorize = (requiredPermission, getFolderId) => {
  return async (req, res, next) => {
    try {
      const userId = req.user.id;

      const folderId = await getFolderId(req);

      if (!folderId) {
        return res.status(400).json({
          success: false,
          message: "Folder ID is required for authorization",
        });
      }

      const access = await getFolderAccess(folderId, userId);

      const allowedPermissions = ROLE_PERMISSIONS[access.role] || [];

      if (!allowedPermissions.includes(requiredPermission)) {
        return res.status(403).json({
          success: false,
          message: "You do not have permission to perform this action",
        });
      }

      req.folderAccess = access;

      return next();
    } catch (error) {
      console.error("Authorization error:", error);

      return res.status(error.statusCode || 500).json({
        success: false,
        message: error.statusCode
          ? error.message
          : "Failed to verify permissions",
      });
    }
  };
};