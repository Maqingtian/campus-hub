import assert from "node:assert/strict";
import test from "node:test";
import { normalizeQuestionTags, slugifyQuestionTag } from "../../src/lib/question-tags";

// 验证标签 slug 能稳定处理空格、大小写和中文内容。
test("slugifyQuestionTag 应返回稳定 slug", () => {
  assert.equal(slugifyQuestionTag("  Exam Review  "), "exam-review");
  assert.equal(slugifyQuestionTag("校园 生活"), "校园-生活");
  assert.equal(slugifyQuestionTag("C++ 问题"), "c-问题");
});

// 验证标签规范化会去重、去空值并保持原始顺序。
test("normalizeQuestionTags 应正确规范化标签数组", () => {
  const result = normalizeQuestionTags([
    "考试复习",
    "  ",
    "校园生活",
    "Exam Review",
    "exam-review",
    "考试复习",
  ]);

  assert.deepEqual(result, [
    { name: "考试复习", slug: "考试复习" },
    { name: "校园生活", slug: "校园生活" },
    { name: "Exam Review", slug: "exam-review" },
  ]);
});
