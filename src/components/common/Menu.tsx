// The app's menus: Radix dropdown primitives drawn with Arc's dropdown-menu styles. Arc's own DropdownMenu takes
// a flat item list and a text trigger, so it cannot hold icon triggers, radio items, submenus or shortcut hints.
import * as Primitive from "@radix-ui/react-dropdown-menu";
import Check from "lucide-react/dist/esm/icons/check.mjs";
import ChevronRight from "lucide-react/dist/esm/icons/chevron-right.mjs";
import type { ComponentProps, ReactNode } from "react";

import styles from "./Menu.module.css";
import arc from "@/components/arc/dropdown-menu/dropdown-menu.module.css";

const join = (...names: (string | false | undefined)[]): string => names.filter(Boolean).join(" ");

export const Menu = Primitive.Root;
export const MenuTrigger = Primitive.Trigger;
export const MenuSub = Primitive.Sub;
export const MenuRadioGroup = Primitive.RadioGroup;

export function MenuContent({
  className,
  sideOffset = 4,
  collisionPadding = 8,
  ...props
}: ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Content
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={join(arc.menu, styles.menu, className)}
        {...props}
      />
    </Primitive.Portal>
  );
}

interface ItemParts {
  icon?: ReactNode;
  shortcut?: string;
  destructive?: boolean;
}

function ItemBody({ icon, shortcut, children }: Omit<ItemParts, "destructive"> & { children: ReactNode }) {
  return (
    <>
      {icon ? (
        <span className={join(arc.icon, styles.icon)} aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className={styles.label}>{children}</span>
      {shortcut ? <kbd className={styles.shortcut}>{shortcut}</kbd> : null}
    </>
  );
}

export function MenuItem({
  icon,
  shortcut,
  destructive,
  className,
  children,
  ...props
}: ComponentProps<typeof Primitive.Item> & ItemParts) {
  return (
    <Primitive.Item className={join(arc.item, styles.item, destructive && arc.destructive, className)} {...props}>
      <ItemBody icon={icon} shortcut={shortcut}>
        {children}
      </ItemBody>
    </Primitive.Item>
  );
}

export function MenuRadioItem({
  icon,
  className,
  children,
  ...props
}: ComponentProps<typeof Primitive.RadioItem> & Pick<ItemParts, "icon">) {
  return (
    <Primitive.RadioItem className={join(arc.item, styles.item, className)} {...props}>
      <ItemBody icon={icon}>{children}</ItemBody>
      <Primitive.ItemIndicator className={styles.indicator}>
        <Check aria-hidden="true" />
      </Primitive.ItemIndicator>
    </Primitive.RadioItem>
  );
}

/** An item that stays ticked. The menu stays open after a choice, so several can be chosen in a row. */
export function MenuCheckboxItem({
  icon,
  className,
  children,
  onSelect,
  ...props
}: ComponentProps<typeof Primitive.CheckboxItem> & Pick<ItemParts, "icon">) {
  return (
    <Primitive.CheckboxItem
      className={join(arc.item, styles.item, className)}
      onSelect={(event) => {
        event.preventDefault();
        onSelect?.(event);
      }}
      {...props}
    >
      <ItemBody icon={icon}>{children}</ItemBody>
      <Primitive.ItemIndicator className={styles.indicator}>
        <Check aria-hidden="true" />
      </Primitive.ItemIndicator>
    </Primitive.CheckboxItem>
  );
}

export function MenuSubTrigger({
  icon,
  className,
  children,
  ...props
}: ComponentProps<typeof Primitive.SubTrigger> & Pick<ItemParts, "icon">) {
  return (
    <Primitive.SubTrigger className={join(arc.item, styles.item, className)} {...props}>
      <ItemBody icon={icon}>{children}</ItemBody>
      <ChevronRight className={styles.indicator} aria-hidden="true" />
    </Primitive.SubTrigger>
  );
}

export function MenuSubContent({
  className,
  collisionPadding = 8,
  ...props
}: ComponentProps<typeof Primitive.SubContent>) {
  return (
    <Primitive.Portal>
      <Primitive.SubContent
        collisionPadding={collisionPadding}
        className={join(arc.menu, styles.menu, className)}
        {...props}
      />
    </Primitive.Portal>
  );
}

export function MenuSeparator({ className, ...props }: ComponentProps<typeof Primitive.Separator>) {
  return <Primitive.Separator className={join(arc.separator, className)} {...props} />;
}

export function MenuLabel({ className, ...props }: ComponentProps<typeof Primitive.Label>) {
  return <Primitive.Label className={join(styles.heading, className)} {...props} />;
}
