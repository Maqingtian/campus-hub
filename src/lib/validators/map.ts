import { z } from "zod";
import { paginationQuerySchema } from "@/lib/validators/common";

export const createMapPlaceSchema = z.object({
  categoryCode: z.string().trim().min(1).max(50),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(5000).optional(),
  address: z.string().trim().max(300).optional(),
  locationType: z.enum(["MAP_POINT", "CANTEEN_WINDOW"]),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  canteenName: z.string().trim().max(120).optional(),
  canteenFloor: z.string().trim().max(40).optional(),
  canteenWindow: z.string().trim().max(60).optional(),
}).superRefine((value, context) => {
  if (value.locationType === "MAP_POINT") {
    if (typeof value.latitude !== "number") {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "地图点位必须提供纬度",
        path: ["latitude"],
      });
    }

    if (typeof value.longitude !== "number") {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "地图点位必须提供经度",
        path: ["longitude"],
      });
    }
  }

  if (value.locationType === "CANTEEN_WINDOW") {
    if (!value.canteenName || value.canteenName.length === 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "食堂窗口必须提供食堂名称",
        path: ["canteenName"],
      });
    }

    if (!value.canteenFloor || value.canteenFloor.length === 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "食堂窗口必须提供楼层",
        path: ["canteenFloor"],
      });
    }

    if (!value.canteenWindow || value.canteenWindow.length === 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "食堂窗口必须提供窗口号",
        path: ["canteenWindow"],
      });
    }
  }
});

export const upsertMapReviewSchema = z.object({
  type: z.enum(["RECOMMEND", "WARN"]),
  rating: z.number().int().min(1).max(5),
  content: z.string().trim().min(1).max(2000),
});

export const mapPlaceListQuerySchema = paginationQuerySchema.extend({
  category: z.string().trim().optional(),
});

export const mapReviewListQuerySchema = paginationQuerySchema;

export const geocodeQuerySchema = z.object({
  address: z.string().trim().min(1).max(300),
  provider: z.enum(["mock", "nominatim"]).optional(),
});
