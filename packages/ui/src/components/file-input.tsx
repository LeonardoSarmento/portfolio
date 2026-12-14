"use client";

import { PaperclipIcon, UploadSimpleIcon, XIcon } from "@phosphor-icons/react";
import {
  FileInput as FileInputPrimitive,
  FileInputDropzone as FileInputDropzonePrimitive,
  FileInputItem as FileInputItemPrimitive,
  FileInputItemRemove as FileInputItemRemovePrimitive,
  FileInputList as FileInputListPrimitive,
  FileInputTrigger as FileInputTriggerPrimitive,
  formatFileSize,
} from "@ui-sdk/react/file-input";
import { cn } from "cn";
import * as React from "react";

import { buttonVariants } from "./button";
import { controlButtonClass } from "../lib/control-styles";

// ui-sdk's file input with the project's look: a drop zone with a trigger beside it (a keyboard
// cannot drop), and the list of chosen files with a remove button each.
function FileInput(props: React.ComponentProps<typeof FileInputPrimitive>) {
  return <FileInputPrimitive data-slot="file-input" {...props} />;
}

function FileInputDropzone({
  className,
  children,
  ...props
}: React.ComponentProps<typeof FileInputDropzonePrimitive>) {
  return (
    <FileInputDropzonePrimitive
      data-slot="file-input-dropzone"
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-input bg-input/10 px-4 py-6 text-center text-xs text-muted-foreground transition-colors data-[drag-over]:border-ring data-[drag-over]:bg-muted data-[drag-reject]:border-destructive",
        className,
      )}
      {...props}
    >
      {children}
    </FileInputDropzonePrimitive>
  );
}

function FileInputTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof FileInputTriggerPrimitive>) {
  return (
    <FileInputTriggerPrimitive
      data-slot="file-input-trigger"
      className={cn(buttonVariants({ variant: "outline", size: "sm" }), className)}
      {...props}
    >
      {children ?? (
        <>
          <UploadSimpleIcon aria-hidden="true" />
          Escolher arquivos
        </>
      )}
    </FileInputTriggerPrimitive>
  );
}

function FileInputList({
  className,
  ...props
}: React.ComponentProps<typeof FileInputListPrimitive>) {
  return (
    <FileInputListPrimitive
      data-slot="file-input-list"
      className={cn("mt-2 flex flex-col gap-1", className)}
      {...props}
    />
  );
}

function FileInputItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof FileInputItemPrimitive>) {
  return (
    <FileInputItemPrimitive
      data-slot="file-input-item"
      className={cn(
        "flex items-center gap-2 rounded-md border bg-muted/30 px-2 py-1 text-xs",
        className,
      )}
      {...props}
    >
      {children ??
        (({ file }) => (
          <>
            <PaperclipIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">{file.name}</span>
            <span className="shrink-0 tabular-nums text-muted-foreground">
              {formatFileSize(file.size)}
            </span>
            <FileInputItemRemove aria-label={`Remover ${file.name}`} />
          </>
        ))}
    </FileInputItemPrimitive>
  );
}

function FileInputItemRemove({
  className,
  children,
  ...props
}: React.ComponentProps<typeof FileInputItemRemovePrimitive>) {
  return (
    <FileInputItemRemovePrimitive
      data-slot="file-input-item-remove"
      aria-label="Remover arquivo"
      className={cn(controlButtonClass, className)}
      {...props}
    >
      {children ?? <XIcon aria-hidden="true" />}
    </FileInputItemRemovePrimitive>
  );
}

export {
  FileInput,
  FileInputDropzone,
  FileInputItem,
  FileInputItemRemove,
  FileInputList,
  FileInputTrigger,
  formatFileSize,
};
