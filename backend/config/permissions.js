export const ROLE_PERMISSIONS = {
  admin: [
    "item:read",
    "item:download",
    "item:create",
    "item:update",
    "item:delete",
    "sharing:viewer",
    "sharing:editor",
    "sharing:contributor",
    "sharing:revoke",
    "sharing:manage",
  ],

  contributor: [
    "item:read",
    "item:download",
    "item:create",
    "item:update",
    "item:delete",
    "sharing:viewer",
    "sharing:editor",
    "sharing:revoke",
  ],

  editor: ["item:read", "item:download", "item:create", "item:update"],

  viewer: ["item:read", "item:download"],
};
