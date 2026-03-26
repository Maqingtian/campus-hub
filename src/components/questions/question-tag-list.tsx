"use client";

type QuestionTagItem = {
  id?: string;
  name: string;
  slug: string;
};

type QuestionTagListProps = {
  tags: QuestionTagItem[];
  onSelectTag?: (tag: QuestionTagItem) => void;
  activeTagSlug?: string;
};

export function QuestionTagList({ tags, onSelectTag, activeTagSlug }: QuestionTagListProps) {
  if (tags.length === 0) {
    return null;
  }

  return (
    <div className="question-tag-row">
      {tags.map((tag) =>
        onSelectTag ? (
          <button
            key={tag.slug}
            type="button"
            className={activeTagSlug === tag.slug ? "question-tag-chip question-tag-chip-active" : "question-tag-chip"}
            onClick={() => onSelectTag(tag)}
          >
            #{tag.name}
          </button>
        ) : (
          <span key={tag.slug} className="question-tag-chip">
            #{tag.name}
          </span>
        ),
      )}
    </div>
  );
}
