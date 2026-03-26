-- 为搭子申请增加“已撤回”状态。
ALTER TYPE "public"."ApplicationStatus" ADD VALUE IF NOT EXISTS 'WITHDRAWN';

-- 新增邮箱验证码用途枚举。
CREATE TYPE "public"."EmailVerificationPurpose" AS ENUM ('REGISTER', 'VERIFY_EMAIL');

-- 用户新增邮箱验证完成时间。
ALTER TABLE "public"."User"
ADD COLUMN "emailVerifiedAt" TIMESTAMP(3);

-- 搭子需求新增更丰富的描述字段。
ALTER TABLE "public"."PartnerPost"
ADD COLUMN "meetingPoint" TEXT,
ADD COLUMN "scheduleText" TEXT,
ADD COLUMN "contactNote" TEXT;

-- 新增邮箱验证码表。
CREATE TABLE "public"."EmailVerificationCode" (
  "id" TEXT NOT NULL,
  "userId" TEXT,
  "email" TEXT NOT NULL,
  "purpose" "public"."EmailVerificationPurpose" NOT NULL,
  "codeHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "consumedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "EmailVerificationCode_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "EmailVerificationCode_email_purpose_expiresAt_idx"
  ON "public"."EmailVerificationCode"("email", "purpose", "expiresAt");

CREATE INDEX "EmailVerificationCode_userId_purpose_expiresAt_idx"
  ON "public"."EmailVerificationCode"("userId", "purpose", "expiresAt");

ALTER TABLE "public"."EmailVerificationCode"
ADD CONSTRAINT "EmailVerificationCode_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "public"."User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
