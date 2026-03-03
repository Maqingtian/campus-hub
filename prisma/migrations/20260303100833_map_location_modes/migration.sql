-- CreateEnum
CREATE TYPE "public"."MapPlaceLocationType" AS ENUM ('MAP_POINT', 'CANTEEN_WINDOW');

-- AlterTable
ALTER TABLE "public"."MapPlace" ADD COLUMN     "canteenFloor" TEXT,
ADD COLUMN     "canteenName" TEXT,
ADD COLUMN     "canteenWindow" TEXT,
ADD COLUMN     "locationType" "public"."MapPlaceLocationType" NOT NULL DEFAULT 'MAP_POINT',
ALTER COLUMN "latitude" DROP NOT NULL,
ALTER COLUMN "longitude" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "MapPlace_locationType_idx" ON "public"."MapPlace"("locationType");
