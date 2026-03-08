// 判断字符串是否疑似乱码（常见于 .env 编码不一致导致的中文错乱）。
export function hasLikelyMojibake(value: string) {
  return /[\uFFFD\u0400-\u04FF]/.test(value);
}

// 读取展示文本时做兜底，若检测到疑似乱码则回退到默认值。
export function normalizeDisplayText(rawValue: string | undefined, fallback: string) {
  const value = (rawValue ?? "").trim();

  if (value.length === 0) {
    return fallback;
  }

  if (hasLikelyMojibake(value)) {
    return fallback;
  }

  return value;
}

