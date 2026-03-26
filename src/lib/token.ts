import { createHash, randomBytes, randomInt } from "node:crypto";

// 生成用于重置密码的一次性明文令牌。
export function generatePlainToken() {
  return randomBytes(32).toString("hex");
}

// 生成六位数字验证码，便于邮箱校验和注册流程使用。
export function generateVerificationCode() {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

// 将令牌转换为固定长度哈希，避免明文令牌落库。
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
