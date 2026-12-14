import { useState } from "react";

import { AttachmentsField, CoverField } from "@/components/posts/post-attachments";
import { PostEditorDetails } from "@/components/posts/post-editor-details";
import { PostEditorDocument } from "@/components/posts/post-editor-document";
import { PostEditorFailureBanner } from "@/components/posts/post-editor-failure-banner";
import { PostEditorPhoneBar } from "@/components/posts/post-editor-phone-bar";
import { PostEditorPublishSheet } from "@/components/posts/post-editor-publish-sheet";
import { PostEditorSubject } from "@/components/posts/post-editor-subject";
import { PostEditorTips } from "@/components/posts/post-editor-tips";
import { PostEditorToolbar } from "@/components/posts/post-editor-toolbar";
import { UnsavedChangesDialog } from "@/components/posts/unsaved-changes-dialog";
import { VersionsSheet } from "@/components/posts/versions-sheet";
import { useIsPhone, useSeen } from "@/lib/first-visit";
import { draftSignature, saveStatusText } from "@/lib/post-draft";
import { useI18n } from "@/i18n/react";
import type { Existing, Mode } from "@/lib/post-draft";
import { usePostMutations } from "@/lib/posts-admin";
import { usePostActions } from "@/lib/use-post-actions";
import { usePostForm } from "@/lib/use-post-form";
import { usePostLeaveGuard } from "@/lib/use-post-leave-guard";
import { usePostSaver } from "@/lib/use-post-saver";

// Writes a post: a visual editor over Markdown, with the Markdown mode and a live preview a click
// away. A draft saves itself; a published post is only changed by an explicit save, because every
// save of it is live. Leaving with unsaved changes asks first.
//
// This file composes the parts: the form (use-post-form), saving (use-post-saver), the leave guard
// (use-post-leave-guard), the actions (use-post-actions), and the UI blocks under components/posts.

export function PostEditor({ post, initialSubject }: { post?: Existing; initialSubject?: string }) {
  const { t, locale } = useI18n();
  const mutations = usePostMutations();
  const tipsSeen = useSeen("editor-tips");
  // The cover and attachments live in the side panel on a desktop and under the text on a phone: rendered once, never both.
  const phone = useIsPhone();
  const [mode, setMode] = useState<Mode>("visual");
  const [versions, setVersions] = useState(false);
  const [confirmingPublish, setConfirmingPublish] = useState(false);

  const form = usePostForm(post, initialSubject);
  const { subject, slug, body, labelList, errors, labelField } = form;
  const published = post?.status === "published";
  const slugChanged = published && slug !== post?.slug;

  const saver = usePostSaver({ post, published, subject, slug, body, labelList, mutations, setErrors: form.setErrors });
  const guard = usePostLeaveGuard(saver.signatureRef, saver.savedRef);
  const actions = usePostActions({
    post,
    published,
    slug,
    idRef: saver.idRef,
    save: saver.save,
    signatureRef: saver.signatureRef,
    savedRef: saver.savedRef,
    markSaved: saver.markSaved,
    goTo: guard.goTo,
    mutations,
  });

  /** A restored version becomes the text on the form; the server already holds it, so it counts as saved. */
  const applyVersion = (version: { subject: string; slug: string; labels: Array<string>; body: string }) => {
    form.applyVersion(version);
    saver.markSaved(draftSignature(version.subject, version.slug, version.labels, version.body));
    saver.setSaveState({ kind: "saved", at: new Date(), auto: false });
  };

  const subjectField = (
    <PostEditorSubject form={form} error={errors.subject} labels={labelField} />
  );

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void actions.onSave();
      }}
      className="font-ui flex h-full min-h-0 flex-col text-sm"
    >
      <PostEditorPhoneBar
        published={published}
        busy={actions.busy}
        dirty={saver.dirty}
        saveState={saver.saveState}
        onSave={() => void actions.onSave()}
        onRequestPublish={() => setConfirmingPublish(true)}
      />
      {saver.saveState.kind === "failed" ? (
        <PostEditorFailureBanner message={saver.saveState.message} onRetry={() => void actions.onSave()} />
      ) : null}
      {tipsSeen ? null : <PostEditorTips />}
      <PostEditorToolbar
        existing={Boolean(post)}
        subject={subject}
        saveText={saveStatusText(saver.saveState, saver.dirty, published, t, locale)}
        postId={saver.postId}
        published={published}
        mode={mode}
        onModeChange={setMode}
        busy={actions.busy}
        onOpenVersions={() => setVersions(true)}
        onUnpublish={actions.onUnpublish}
        onPublish={actions.onPublish}
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-visible">
        <PostEditorDocument
          mode={mode}
          onModeChange={setMode}
          subject={subject}
          subjectField={subjectField}
          body={body}
          bodyError={errors.body}
          onBodyChange={form.onBodyChange}
        />

        {phone ? (
          <section aria-label={t("editor.coverAndFiles")} data-testid="phone-attachments" className="border-line flex flex-none flex-col gap-[18px] border-t px-5 pt-5 pb-28">
            <CoverField postId={saver.postId} ensureId={saver.ensureSaved} />
            <AttachmentsField postId={saver.postId} ensureId={saver.ensureSaved} onIdle={actions.afterAttachments} />
          </section>
        ) : null}

        <PostEditorDetails
          phone={phone}
          existing={Boolean(post)}
          published={published}
          subject={subject}
          body={body}
          form={form}
          slugChanged={slugChanged}
          slugError={errors.slug}
          labels={labelField}
          postId={saver.postId}
          ensureSaved={saver.ensureSaved}
          afterAttachments={actions.afterAttachments}
          busy={actions.busy}
          onDelete={actions.onDelete}
        />
      </div>

      <PostEditorPublishSheet
        open={confirmingPublish}
        slug={slug}
        busy={actions.busy}
        onClose={() => setConfirmingPublish(false)}
        onPublish={actions.onPublish}
      />

      <VersionsSheet
        open={versions}
        onClose={() => setVersions(false)}
        postId={saver.postId}
        title={subject}
        published={published}
        onRestored={applyVersion}
      />

      <UnsavedChangesDialog
        open={guard.dialog.open}
        onOpenChange={guard.dialog.onOpenChange}
        onStay={guard.dialog.onStay}
        onLeave={guard.dialog.onLeave}
      />
    </form>
  );
}
