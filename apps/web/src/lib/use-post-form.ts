import { slugify } from "@portfolio/api/schemas/post";
import { useState } from "react";
import type { KeyboardEvent } from "react";

import { addLabels, splitLabels } from "@/lib/post-draft";
import type { Existing, Field, FieldErrors } from "@/lib/post-draft";

/** What the label field needs: the chips, the text being typed, the labels in effect, and its handlers. */
export type LabelFieldModel = {
  chips: Array<string>;
  draft: string;
  /** The chips plus what is typed and not yet committed. */
  list: Array<string>;
  error?: string;
  onValue: (next: string, details: { source?: string }) => void;
  onKey: (event: KeyboardEvent) => void;
  onCommit: () => void;
  onRemove: (label: string) => void;
};

/**
 * The editor's form fields (subject, slug, body, labels) and the error shown for each. The slug follows
 * the subject until the author types in it. Saving and navigation are not here.
 */
export function usePostForm(post: Existing | undefined, initialSubject: string | undefined) {
  const [subject, setSubject] = useState(post?.subject ?? initialSubject ?? "");
  const [slug, setSlug] = useState(post?.slug ?? slugify(initialSubject ?? ""));
  // Until the author types in the slug field, it follows the subject.
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [body, setBody] = useState(post?.body ?? "");
  // The labels already turned into chips, and the text being typed for the next one.
  const [labels, setLabels] = useState(post?.labels ?? []);
  const [labelDraft, setLabelDraft] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});

  // What counts as the post's labels: the chips plus what is typed and not yet committed.
  const labelList = addLabels(labels, splitLabels(labelDraft));

  const clearError = (field: Field) => setErrors((current) => ({ ...current, [field]: undefined }));

  const commitDraft = () => {
    if (labelDraft.trim()) {
      setLabels(labelList);
      setLabelDraft("");
    }
  };

  const onLabelValue = (next: string, details: { source?: string }) => {
    // An agent that sets the field means the whole list, not one more label.
    const base = details.source === "agent" ? [] : labels;
    const parts = next.split(",");
    const typed = parts.pop() ?? "";
    // A comma closes a label: what came before it becomes a chip.
    if (parts.length > 0 || base !== labels) {
      setLabels(addLabels(base, splitLabels(parts.join(","))));
    }
    setLabelDraft(typed.replace(/^\s+/, ""));
    clearError("labels");
  };

  const onLabelKey = (event: KeyboardEvent) => {
    if (event.key === "Enter" && labelDraft.trim()) {
      event.preventDefault();
      commitDraft();
    } else if (event.key === "Backspace" && !event.repeat && !labelDraft && labels.length > 0) {
      setLabels(labels.slice(0, -1));
    }
  };

  const labelField: LabelFieldModel = {
    chips: labels,
    draft: labelDraft,
    list: labelList,
    error: errors.labels,
    onValue: onLabelValue,
    onKey: onLabelKey,
    onCommit: commitDraft,
    onRemove: (label) => setLabels(labels.filter((x) => x !== label)),
  };

  const onSubjectChange = (value: string) => {
    setSubject(value);
    clearError("subject");
    if (!slugTouched) {
      setSlug(slugify(value));
      clearError("slug");
    }
  };

  const onSlugChange = (value: string) => {
    setSlugTouched(true);
    setSlug(value);
    clearError("slug");
  };

  const onBodyChange = (next: string) => {
    setBody(next);
    clearError("body");
  };

  /** A restored version becomes the text on the form. Marking it saved is the caller's job. */
  const applyVersion = (version: { subject: string; slug: string; labels: Array<string>; body: string }) => {
    setSubject(version.subject);
    setSlug(version.slug);
    setSlugTouched(true);
    setBody(version.body);
    setLabels(version.labels);
    setLabelDraft("");
    setErrors({});
  };

  return {
    subject,
    slug,
    body,
    labelList,
    errors,
    setErrors,
    labelField,
    onSubjectChange,
    onSlugChange,
    onBodyChange,
    applyVersion,
  };
}

export type PostForm = ReturnType<typeof usePostForm>;
