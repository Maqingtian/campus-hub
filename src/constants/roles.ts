export const roles = {
  USER: "USER",
  ADMIN: "ADMIN",
} as const;

export type RoleValue = (typeof roles)[keyof typeof roles];
