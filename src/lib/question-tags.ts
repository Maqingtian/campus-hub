type NormalizedQuestionTag = {
  name: string;
  slug: string;
};

// 将标签文本转换为稳定 slug，便于筛选、去重和 URL 传递。
export function slugifyQuestionTag(value: string) {
  return value
    .trim()
    .toLocaleLowerCase("zh-CN")
    .normalize("NFKC")
    .replace(/[\s_]+/g, "-")
    .replace(/[^\p{Letter}\p{Number}-]+/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

// 统一规范化问题标签，去除空值、重复项并保持输入顺序。
export function normalizeQuestionTags(values: string[]) {
  const seen = new Set<string>();
  const result: NormalizedQuestionTag[] = [];

  for (const value of values) {
    const name = value.trim().normalize("NFKC");
    const slug = slugifyQuestionTag(name);

    if (!name || !slug || seen.has(slug)) {
      continue;
    }

    seen.add(slug);
    result.push({ name, slug });
  }

  return result;
}
