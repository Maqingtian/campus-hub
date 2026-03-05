import test from "node:test";

// 服务层集成测试骨架：本用例默认跳过，后续可接入测试数据库与清理脚本。
test.skip("questions service 集成测试骨架", async () => {
  // 1. 准备测试用户和测试问题（建议使用独立 schema 或事务回滚）。
  // 2. 调用 service 函数（createQuestion/listQuestions/getQuestionDetail）。
  // 3. 断言分页、排序、软删除过滤与权限规则。
  // 4. 清理测试数据，避免污染本地开发库。
});
