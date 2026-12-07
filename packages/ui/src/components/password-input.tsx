"use client";

import { EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import {
  PasswordInput as PasswordInputPrimitive,
  PasswordInputControl as PasswordInputControlPrimitive,
  PasswordInputToggle as PasswordInputTogglePrimitive,
} from "@ui-sdk/react/password-input";
import { cn } from "cn";
import * as React from "react";

import { controlButtonClass, controlClass } from "../lib/control-styles";

// ui-sdk's password input with the project's look: the control, and the button that shows it. The
// field's label names the control; the toggle is named for what it does.
function PasswordInput({
  className,
  ...props
}: React.ComponentProps<typeof PasswordInputPrimitive>) {
  return (
    <PasswordInputPrimitive
      data-slot="password-input"
      className={cn("relative flex w-full items-center", className)}
      {...props}
    />
  );
}

function PasswordInputControl({
  className,
  ...props
}: React.ComponentProps<typeof PasswordInputControlPrimitive>) {
  return (
    <PasswordInputControlPrimitive
      data-slot="password-input-control"
      className={cn(controlClass, "pr-8 [&::-ms-clear]:hidden [&::-ms-reveal]:hidden", className)}
      {...props}
    />
  );
}

function PasswordInputToggle({
  className,
  children,
  ...props
}: React.ComponentProps<typeof PasswordInputTogglePrimitive>) {
  return (
    <PasswordInputTogglePrimitive
      data-slot="password-input-toggle"
      aria-label="Mostrar senha"
      className={cn(controlButtonClass, "absolute right-1", className)}
      {...props}
    >
      {children ??
        ((state) =>
          state.visible ? <EyeSlashIcon aria-hidden="true" /> : <EyeIcon aria-hidden="true" />)}
    </PasswordInputTogglePrimitive>
  );
}

export { PasswordInput, PasswordInputControl, PasswordInputToggle };
