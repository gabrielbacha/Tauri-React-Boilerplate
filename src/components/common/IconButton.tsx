import { forwardRef, type ReactNode } from "react";

import { Button, type ButtonProps } from "@/components/arc/button/button";

import styles from "./IconButton.module.css";

export interface IconButtonProps extends Omit<ButtonProps, "children" | "size"> {
  /** The accessible name. Icon-only buttons have no visible text, so the label is required. */
  label: string;
  /** sm (32px, the default) in toolbars, rows and menus; md (40px) beside the buttons in a content row. */
  size?: "sm" | "md";
  children: ReactNode;
}

/** A square, icon-only Arc ghost button at one of Arc's control heights. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, className, variant = "ghost", size = "sm", children, ...props },
  ref,
) {
  return (
    <Button
      ref={ref}
      type="button"
      variant={variant}
      size={size}
      data-size={size}
      aria-label={label}
      className={[styles.icon, className].filter(Boolean).join(" ")}
      {...props}
    >
      {children}
    </Button>
  );
});
