-- AlterTable
ALTER TABLE "public"."User"
ADD COLUMN "questionEmailNotificationsEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "activityEmailNotificationsEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "partnerEmailNotificationsEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "mapEmailNotificationsEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "systemEmailNotificationsEnabled" BOOLEAN NOT NULL DEFAULT true;
