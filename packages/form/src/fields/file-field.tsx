import {
  FileInput,
  FileInputDropzone,
  FileInputItem,
  FileInputList,
  FileInputTrigger,
} from "@portfolio/ui/components/file-input";

import { useFieldContext } from "../context";
import { FieldFrame } from "../field-frame";
import type { FrameProps } from "../field-frame";

type FileFieldProps = FrameProps & {
  accept?: ReadonlyArray<string>;
  multiple?: boolean;
  maxFiles?: number;
  maxSize?: number;
  hint?: string;
};

export function FileField({
  label,
  description,
  hideLabel,
  hideError,
  required,
  error,
  className,
  accept,
  multiple,
  maxFiles,
  maxSize,
  hint,
}: FileFieldProps) {
  const field = useFieldContext<Array<File>>();
  return (
    <FieldFrame {...{ label, description, hideLabel, hideError, required, className, error }}>
      {({ id, name, ...aria }) => (
        <FileInput
          name={name}
          multiple={multiple}
          accept={accept ? [...accept] : undefined}
          maxFiles={maxFiles}
          maxSize={maxSize}
          value={field.state.value ?? []}
          onValueChange={(files) => field.handleChange(files ?? [])}
        >
          <FileInputDropzone>
            <p>{hint ?? "Arraste arquivos até aqui"}</p>
            <FileInputTrigger id={id} {...aria} />
          </FileInputDropzone>
          <FileInputList aria-label="Arquivos escolhidos">
            <FileInputItem />
          </FileInputList>
        </FileInput>
      )}
    </FieldFrame>
  );
}
