type ApiSuccess = {
  ok: true;
  data: unknown;
};

type ApiFailure = {
  ok: false;
  error: {
    code: string;
    message: string;
  };
};

type ApiEnvelope = ApiSuccess | ApiFailure;

type SmokeCase = {
  name: string;
  path: string;
  method?: "GET" | "POST" | "PATCH" | "DELETE";
};

const BASE_URL = process.env.API_BASE_URL ?? "http://localhost:3000";

const cases: SmokeCase[] = [
  { name: "问题列表", path: "/api/questions?page=1&pageSize=5" },
  { name: "活动列表", path: "/api/activities?page=1&pageSize=5" },
  { name: "搭子列表", path: "/api/partners?page=1&pageSize=5" },
  { name: "地图分类", path: "/api/map/categories" },
  { name: "地图地点", path: "/api/map/places?page=1&pageSize=5" },
];

function assertEnvelope(payload: unknown) {
  if (!payload || typeof payload !== "object" || !("ok" in payload)) {
    throw new Error("响应缺少 ok 字段");
  }

  const envelope = payload as ApiEnvelope;

  if (envelope.ok) {
    if (!("data" in envelope)) {
      throw new Error("成功响应缺少 data 字段");
    }
    return;
  }

  if (!envelope.error || typeof envelope.error.code !== "string" || typeof envelope.error.message !== "string") {
    throw new Error("失败响应缺少标准 error 结构");
  }
}

async function run() {
  console.log(`开始执行 API 冒烟测试，目标地址：${BASE_URL}`);

  const results: Array<{ name: string; status: number; ok: boolean; message: string }> = [];

  for (const item of cases) {
    const url = `${BASE_URL}${item.path}`;

    try {
      const response = await fetch(url, {
        method: item.method ?? "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const payload = (await response.json()) as unknown;
      assertEnvelope(payload);

      results.push({
        name: item.name,
        status: response.status,
        ok: true,
        message: "结构通过",
      });
    } catch (error) {
      results.push({
        name: item.name,
        status: 0,
        ok: false,
        message: (error as Error).message,
      });
    }
  }

  const passed = results.filter((item) => item.ok).length;
  const failed = results.length - passed;

  for (const item of results) {
    console.log(
      `${item.ok ? "[PASS]" : "[FAIL]"} ${item.name} | status=${item.status} | ${item.message}`,
    );
  }

  console.log(`总计 ${results.length} 项，成功 ${passed} 项，失败 ${failed} 项。`);

  if (failed > 0) {
    process.exit(1);
  }
}

run().catch((error) => {
  console.error("API 冒烟测试执行失败：", error);
  process.exit(1);
});
