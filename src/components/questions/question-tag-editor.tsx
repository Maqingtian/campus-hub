"use client";

import { KeyboardEvent } from "react";
import { slugifyQuestionTag } from "@/lib/question-tags";

type QuestionTagOption = {
  id: string;
  name: string;
  slug: string;
  usageCount?: number;
};

type QuestionTagEditorProps = {
  availableTags: QuestionTagOption[];
  selectedTags: string[];
  tagInput: string;
  disabled?: boolean;
  onTagInputChange: (value: string) => void;
  onAddTag: (value: string) => void;
  onRemoveTag: (value: string) => void;
};

export function QuestionTagEditor({
  availableTags,
  selectedTags,
  tagInput,
  disabled = false,
  onTagInputChange,
  onAddTag,
  onRemoveTag,
}: QuestionTagEditorProps) {
  const selectedTagSlugSet = new Set(selectedTags.map((item) => slugifyQuestionTag(item)));

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      onAddTag(tagInput);
    }
  };

  return (
    <div className="list question-tag-editor">
      <div className="question-tag-editor-head">
        <label htmlFor="questionTagInput">标签</label>
        <span className="meta">最多 5 个，回车可直接添加。</span>
      </div>

      <div className="question-tag-input-row">
        <input
          id="questionTagInput"
          value={tagInput}
          onChange={(event) => onTagInputChange(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="例如：课程学习、校园生活、自习室"
          disabled={disabled}
        />
        <button
          type="button"
          className="secondary"
          onClick={() => onAddTag(tagInput)}
          disabled={disabled || tagInput.trim().length === 0}
        >
          添加标签
        </button>
      </div>

      {selectedTags.length > 0 ? (
        <div className="question-tag-row">
          {selectedTags.map((item) => (
            <button
              key={item}
              type="button"
              className="question-tag-chip question-tag-chip-selected"
              onClick={() => onRemoveTag(item)}
              disabled={disabled}
            >
              #{item}
              <span className="question-tag-remove">移除</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="meta">当前还没有标签。建议至少补 1 到 2 个，方便后续筛选与聚合。</p>
      )}

      <div className="question-tag-suggestions">
        <p className="meta">推荐标签</p>
        <div className="question-tag-row">
          {availableTags.map((item) => (
            <button
              key={item.slug}
              type="button"
              className={selectedTagSlugSet.has(item.slug) ? "question-tag-chip question-tag-chip-active" : "question-tag-chip"}
              onClick={() => (selectedTagSlugSet.has(item.slug) ? onRemoveTag(item.name) : onAddTag(item.name))}
              disabled={disabled}
            >
              #{item.name}
              {typeof item.usageCount === "number" ? <span className="question-tag-count">{item.usageCount}</span> : null}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
