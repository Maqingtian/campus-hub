import assert from "node:assert/strict";
import test from "node:test";
import { generateVerificationCode, hashToken } from "../../src/lib/token";

test("generateVerificationCode 应返回 6 位数字字符串", () => {
  const code = generateVerificationCode();
  assert.match(code, /^\d{6}$/);
});

test("hashToken 应返回稳定哈希", () => {
  assert.equal(hashToken("abc"), hashToken("abc"));
  assert.notEqual(hashToken("abc"), hashToken("abcd"));
});
