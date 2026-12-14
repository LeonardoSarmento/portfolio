import { useAppForm } from "@portfolio/form/public";
import { useStore } from "@tanstack/react-form";
import { slugify } from "@portfolio/api/schemas/post-limits";
import { useRef, useState } from "react";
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
  // Subject and address are fields of the shared form (@portfolio/form); the body and the labels are
  // bespoke controls (the Markdown editor, the chips) that keep their own state below.
  const fields = useAppForm({
    defaultValues: { subject: post?.subject ?? initialSubject ?? "", slug: post?.slug ?? slugify(initialSubject ?? "") },
  });
  const subject = useStore(fields.store, (state) => state.values.subject);
  const slug = useStore(fields.store, (state) => state.values.slug);
  // Until the author types in the slug field, it follows the subject.
  const slugTouched = useRef(Boolean(post));
  // Set while the code (not the author) writes a field, so the change listeners stay out of it.
  const silent = useRef(false);
  const write = (name: "subject" | "slug", value: string) => {
    silent.current = true;
    fields.setFieldValue(name, value);
    silent.current = false;
  };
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

  /** The author changed the subject (the form already holds it): the address follows until it is edited by hand. */
  const onSubjectChange = (value: string) => {
    if (silent.current) {return;}
    clearError("subject");
    if (!slugTouched.current) {
      write("slug", slugify(value));
      clearError("slug");
    }
  };

  /** The author typed in the address: from now on it no longer follows the subject. */
  const onSlugChange = () => {
    if (silent.current) {return;}
    slugTouched.current = true;
    clearError("slug");
  };

  const onBodyChange = (next: string) => {
    setBody(next);
    clearError("body");
  };

  /** A restored version becomes the text on the form. Marking it saved is the caller's job. */
  const applyVersion = (version: { subject: string; slug: string; labels: Array<string>; body: string }) => {
    slugTouched.current = true;
    write("subject", version.subject);
    write("slug", version.slug);
    setBody(version.body);
    setLabels(version.labels);
    setLabelDraft("");
    setErrors({});
  };

  return {
    fields,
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
