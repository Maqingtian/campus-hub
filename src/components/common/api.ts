export type ApiEnvelope<T> =
  | {
      ok: true;
      data: T;
    }
  | {
      ok: false;
      error: {
        code: string;
        message: string;
      };
    };

// 统一处理前端 API 调用，遇到业务错误直接抛出异常。
export async function requestApi<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const payload = (await response.json()) as ApiEnvelope<T>;

  if (!response.ok || !payload.ok) {
    const message = payload.ok ? "请求失败" : payload.error.message;
    throw new Error(message);
  }

  return payload.data;
}

// 格式化时间显示。
export function formatDate(value: string | Date) {
  return new Date(value).toLocaleString("zh-CN", {
    hour12: false,
  });
}
