"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Option } from "@/lib/times";
import form from "./form.module.css";
import styles from "./pick-list.module.css";
import screen from "./screen.module.css";

/**
 * A field that opens a short list below it (AC3.10). The browser's own select is not used,
 * because on a phone it covers the screen. The focus stays on the field, also while the list is open.
 */
export function PickList(props: {
  name: string;
  label: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  /** Shown in place of a list that has no options yet. */
  empty?: string;
  autoFocus?: boolean;
  required?: boolean;
  /** Shown after the label. */
  note?: string;
}) {
  const { name, label, options, value, error } = props;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const chosen = options.findIndex((option) => option.value === value);

  function show() {
    setActive(Math.max(chosen, 0));
    setOpen(true);
  }

  function choose(index: number) {
    if (options[index]) props.onChange(options[index].value);
    setOpen(false);
  }

  // Bring the whole list into view when it opens.
  useEffect(() => {
    if (open) listRef.current?.scrollIntoView({ block: "nearest" });
  }, [open]);

  // Keep the marked option in view, moving only the list and not the page.
  useEffect(() => {
    const list = listRef.current;
    const option = list?.children[active] as HTMLElement | undefined;
    if (!open || !list || !option) return;
    if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop;
    const below = option.offsetTop + option.offsetHeight - list.clientHeight;
    if (below > list.scrollTop) list.scrollTop = below;
  }, [open, active]);

  function onKeyDown(event: KeyboardEvent) {
    const moves: Record<string, number> = {
      ArrowDown: active + 1,
      ArrowUp: active - 1,
      Home: 0,
      End: options.length - 1,
    };
    if (!open) {
      if (!["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) return;
      show();
    } else if (event.key in moves) {
      setActive(Math.min(Math.max(moves[event.key], 0), Math.max(options.length - 1, 0)));
    } else if (event.key === "Enter" || event.key === " ") {
      choose(active);
    } else if (event.key === "Escape") {
      setOpen(false);
    } else {
      return;
    }
    event.preventDefault();
  }

  return (
    <div className={form.field}>
      <span id={`${name}-label`} className={styles.label}>
        {label}
        {props.required && <span className={screen.required}> *</span>}
        {props.note && <span className={screen.note}> {props.note}</span>}
      </span>
      <div className={styles.box}>
        <input type="hidden" name={name} value={value} />
        <button
          type="button"
          role="combobox"
          autoFocus={props.autoFocus}
          className={styles.field}
          aria-labelledby={`${name}-label`}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={`${name}-list`}
          aria-activedescendant={open && options.length > 0 ? `${name}-${active}` : undefined}
          aria-required={props.required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${name}-error` : undefined}
          onClick={(event) => {
            // Safari does not focus a button that is pressed, and the list closes when the focus leaves.
            event.currentTarget.focus();
            if (open) setOpen(false);
            else show();
          }}
          onKeyDown={onKeyDown}
          // A browser may also press a button when the space key goes up, which would undo onKeyDown.
          onKeyUp={(event) => event.key === " " && event.preventDefault()}
          onBlur={() => setOpen(false)}
        >
          {options[chosen]?.label ?? "בחירה"}
        </button>
        {open && options.length === 0 && (
          <p id={`${name}-list`} role="status" className={styles.list}>
            {props.empty}
          </p>
        )}
        {open && options.length > 0 && (
          <div
            ref={listRef}
            id={`${name}-list`}
            role="listbox"
            aria-labelledby={`${name}-label`}
            className={styles.list}
            // Pressing the list, or its scroll bar, must not take the focus and close it.
            onMouseDown={(event) => event.preventDefault()}
          >
            {options.map((option, index) => (
              <div
                key={option.value}
                id={`${name}-${index}`}
                role="option"
                aria-selected={index === chosen}
                data-active={index === active ? true : undefined}
                onClick={() => choose(index)}
              >
                {option.label}
              </div>
            ))}
          </div>
        )}
      </div>
      {error && (
        <p id={`${name}-error`} className={form.error}>
          {error}
        </p>
      )}
    </div>
  );
}
