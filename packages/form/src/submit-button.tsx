import { Button } from "@portfolio/ui/components/button";
import type { ComponentProps, ReactNode } from "react";

import { useFormContext } from "./context";

type SubmitButtonProps = Omit<ComponentProps<typeof Button>, "type" | "children"> & {
  children: ReactNode;
  pending?: ReactNode;
};

// Disabled while the form cannot be submitted or is being submitted; `pending` replaces the text then.
export function SubmitButton({ children, pending = "Enviando...", ...props }: SubmitButtonProps) {
  const form = useFormContext();
  return (
    <form.Subscribe
      selector={(state) => ({ canSubmit: state.canSubmit, isSubmitting: state.isSubmitting })}
    >
      {({ canSubmit, isSubmitting }) => (
        <Button type="submit" disabled={!canSubmit || isSubmitting} {...props}>
          {isSubmitting ? pending : children}
        </Button>
      )}
    </form.Subscribe>
  );
}
