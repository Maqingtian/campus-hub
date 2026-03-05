import { z } from "zod";
import { paginationQuerySchema } from "@/lib/validators/common";

export const notificationListQuerySchema = paginationQuerySchema.extend({
  onlyUnread: z
    .string()
    .optional()
    .transform((value) => value === "true"),
});
