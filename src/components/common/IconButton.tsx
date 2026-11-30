import { forwardRef, type ReactNode } from "react";

import { Button, type ButtonProps } from "@/components/arc/button/button";

import styles from "./IconButton.module.css";

export interface IconButtonProps extends Omit<ButtonProps, "children" | "size"> {
  /** The accessible name. Icon-only buttons have no visible text, so the label is required. */
  label: string;
  children: ReactNode;
}

/** A square, icon-only Arc ghost button at Arc's small control height, the same as every content button. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, className, variant = "ghost", children, ...props },
  ref,
) {
  return (
    <Button
      ref={ref}
      type="button"
      variant={variant}
      size="sm"
      aria-label={label}
      className={[styles.icon, className].filter(Boolean).join(" ")}
      {...props}
    >
      {children}
    </Button>
  );
});
