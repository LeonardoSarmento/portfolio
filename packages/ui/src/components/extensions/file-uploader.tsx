import * as React from "react";
import { cn } from "cn";

import { FileInput, FileInputDropzone, FileInputItem, FileInputList, FileInputTrigger, formatFileSize } from "../file-input";

// Files to send: a drop zone, a button for the keyboard, and the list of what was chosen. Built on ui-sdk's
// file input (the portal's version used react-dropzone). Files that do not fit are left out and the reason
// is said in Portuguese, below the zone.

export type FileUploaderProps = {
  value?: Array<File>;
  onValueChange?: (files: Array<File>) => void;
  /** MIME types, wildcards and extensions: `image/*`, `.pdf`. */
  accept?: ReadonlyArray<string>;
  multiple?: boolean;
  maxFiles?: number;
  /** Bytes per file. */
  maxSize?: number;
  disabled?: boolean;
  /** A line of help inside the zone, under "Arraste e solte". */
  hint?: React.ReactNode;
  className?: string;
};

const REASONS: Record<string, string> = {
  "file-type": "tipo de arquivo não aceito",
  "file-too-large": "arquivo grande demais",
  "file-too-small": "arquivo pequeno demais",
  "too-many-files": "arquivos demais",
};

export function FileUploader({ value, onValueChange, accept, multiple = true, maxFiles, maxSize, disabled, hint, className }: FileUploaderProps) {
  const [rejected, setRejected] = React.useState<Array<string>>([]);
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <FileInput
        multiple={multiple}
        accept={accept ? [...accept] : undefined}
        maxFiles={maxFiles}
        maxSize={maxSize}
        disabled={disabled}
        value={value}
        onValueChange={(next) => {
          setRejected([]);
          onValueChange?.([...next]);
        }}
        onReject={(items) =>
          setRejected(items.map((item) => `${item.file.name}: ${item.reasons.map((reason) => REASONS[reason] ?? reason).join(", ")}`))
        }
      >
        <FileInputDropzone>
          <span>Arraste e solte aqui, ou</span>
          <FileInputTrigger />
          {hint ?? (maxSize ? <span className="text-xs">Até {formatFileSize(maxSize)} por arquivo.</span> : null)}
        </FileInputDropzone>
        <FileInputList>
          <FileInputItem />
        </FileInputList>
      </FileInput>
      {rejected.length > 0 ? (
        <ul role="alert" className="text-destructive m-0 list-none p-0 text-xs">
          {rejected.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
