DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type type_item
    JOIN pg_namespace namespace_item ON namespace_item.oid = type_item.typnamespace
    WHERE type_item.typname = 'MapPlaceLocationType'
      AND namespace_item.nspname = 'public'
  ) THEN
    CREATE TYPE "public"."MapPlaceLocationType" AS ENUM ('MAP_POINT', 'CANTEEN_WINDOW');
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'MapPlace'
  ) THEN
    ALTER TABLE "public"."MapPlace"
      ADD COLUMN IF NOT EXISTS "canteenFloor" TEXT,
      ADD COLUMN IF NOT EXISTS "canteenName" TEXT,
      ADD COLUMN IF NOT EXISTS "canteenWindow" TEXT,
      ADD COLUMN IF NOT EXISTS "locationType" "public"."MapPlaceLocationType" NOT NULL DEFAULT 'MAP_POINT',
      ALTER COLUMN "latitude" DROP NOT NULL,
      ALTER COLUMN "longitude" DROP NOT NULL;

    CREATE INDEX IF NOT EXISTS "MapPlace_locationType_idx" ON "public"."MapPlace"("locationType");
  END IF;
END $$;
