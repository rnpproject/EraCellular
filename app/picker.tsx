"use client";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  Clock3,
  Clock4,
  EyeOff,
  Eye,
  Bookmark,
  Check,
  ChevronDown,
  CircleCheck,
  CircleX,
  ClipboardList,
  FileSearch,
  GraduationCap,
  Inbox,
  MessagesSquare,
  type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  "Penuh waktu": Clock3,
  "Paruh waktu": Clock4,
  Magang: GraduationCap,
  Tutup: EyeOff,
  Aktif: Eye,
  Baru: Inbox,
  Screening: FileSearch,
  Interview: MessagesSquare,
  "Tes praktik": ClipboardList,
  Training: GraduationCap,
  Diterima: CircleCheck,
  Ditolak: CircleX,
  Cadangan: Bookmark,
};

type Choice = string | { value: string; label: string; detail?: string };
export function Picker({
  name,
  label,
  options,
  required = false,
  value: controlled,
  defaultValue,
  onChange,
  disabled,
  compact,
  placeholder,
  editable,
}: {
  name?: string;
  label: string;
  options: Choice[];
  required?: boolean;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  compact?: boolean;
  placeholder?: string;
  editable?: boolean;
}) {
  const choices = options.map((o) =>
    typeof o === "string" ? { label: o, value: o } : o,
  );
  const [local, setLocal] = useState(
    defaultValue ?? (placeholder ? "" : (choices[0]?.value ?? "")),
  );
  const value = controlled ?? local;
  const [typing, setTyping] = useState(false);
  const entries =
    editable && typing
      ? choices.filter((o) =>
          (o.label + " " + (o.detail || ""))
            .toLowerCase()
            .includes(value.trim().toLowerCase()),
        )
      : choices;
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [active, highlight] = useState(-1);
  const open = active >= 0 && entries.length > 0 && !disabled;
  const selected = Math.max(
    0,
    entries.findIndex((o) => o.value === value),
  );
  const current = choices.find((o) => o.value === value);
  const Icon = Object.hasOwn(icons, value) ? icons[value] : null;
  function update(next: string) {
    setLocal(next);
    onChange?.(next);
  }
  function close() {
    highlight(-1);
    setTyping(false);
  }
  useLayoutEffect(() => {
    if (!open) return;
    const button = trigger.current ?? input.current!,
      menu = list.current!;
    function position() {
      const rect = button.getBoundingClientRect();
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop ?? 0;
      const dialog = button.closest("dialog");
      const header = dialog
        ?.querySelector(".editorHeader")
        ?.getBoundingClientRect();
      const footer = dialog
        ?.querySelector(".editorFooter")
        ?.getBoundingClientRect();
      const above =
        rect.top -
        (header?.bottom ?? top + (window.innerWidth <= 900 ? 64 : 0)) -
        12;
      const below =
        (footer?.top ?? top + (viewport?.height ?? window.innerHeight)) -
        rect.bottom -
        12;
      const flip = below < menu.scrollHeight && above > below;
      menu.dataset.side = flip ? "above" : "below";
      menu.style.maxHeight =
        Math.min(304, Math.max(88, flip ? above : below)) + "px";
    }
    position();
    const container = button.closest("dialog") ?? window;
    container.addEventListener("scroll", position, { passive: true });
    window.addEventListener("resize", position);
    window.visualViewport?.addEventListener("resize", position);
    return () => {
      container.removeEventListener("scroll", position);
      window.removeEventListener("resize", position);
      window.visualViewport?.removeEventListener("resize", position);
    };
  }, [open, entries.length]);
  useLayoutEffect(() => {
    const menu = list.current;
    const option = menu?.children[active] as HTMLElement | undefined;
    if (!menu || !option) return;
    const top = option.offsetTop - 4;
    const bottom = top + option.offsetHeight + 8;
    if (top < menu.scrollTop) menu.scrollTop = top;
    else if (bottom > menu.scrollTop + menu.clientHeight)
      menu.scrollTop = bottom - menu.clientHeight;
  }, [active]);

  function choose(index: number) {
    if (!entries[index]) return;
    update(entries[index].value);
    (trigger.current ?? input.current)?.focus({ preventScroll: true });
    close();
  }
  function keyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (
      editable &&
      !["ArrowUp", "ArrowDown", "Escape", "Enter"].includes(event.key)
    )
      return;
    const options = entries.map((o) => o.label);
    const last = options.length - 1;
    if (last < 0) return;
    switch (event.key) {
      case "ArrowDown":
        highlight(open ? Math.min(last, active + 1) : selected);
        break;
      case "ArrowUp":
        highlight(open ? Math.max(0, active - 1) : selected);
        break;
      case "Home":
        highlight(0);
        break;
      case "End":
        highlight(last);
        break;
      case "Escape":
        if (!open) return;
        highlight(-1);
        break;
      case "Enter":
      case " ":
        if (!open) return;
        choose(active);
        break;
      default: {
        if (event.key.length !== 1) return;
        const start = (open ? active : selected) + 1;
        const offset = [
          ...options.slice(start),
          ...options.slice(0, start),
        ].findIndex((s) => s.toLowerCase().startsWith(event.key.toLowerCase()));
        if (offset < 0) return;
        highlight((start + offset) % options.length);
      }
    }
    event.preventDefault();
  }

  const props = {
    id,
    role: "combobox",
    "aria-label": label,
    "aria-expanded": !!open,
    "aria-controls": id + "-list",
    "aria-required": required,
    "aria-activedescendant": open ? id + "-" + active : undefined,
    disabled,
    onKeyDown: keyDown,
    onBlur: close,
  };
  return (
    <div
      className={"pickerField staffSelect" + (compact ? " compactPicker" : "")}
    >
      {!compact && (
        <label htmlFor={id}>
          {label}
          {required && (
            <span className="required" aria-hidden>
              {" "}
              *
            </span>
          )}
        </label>
      )}
      <div className="staffPicker">
        {editable ? (
          <>
            <input
              {...props}
              ref={input}
              autoComplete="off"
              aria-autocomplete="list"
              name={name}
              placeholder={placeholder}
              maxLength={120}
              value={value}
              onFocus={() => highlight(selected)}
              onClick={() => highlight(selected)}
              onChange={(e) => {
                update(e.target.value);
                setTyping(true);
                highlight(0);
              }}
            />
            <ChevronDown size={18} aria-hidden />
          </>
        ) : (
          <>
            {name && <input type="hidden" name={name} value={value} />}
            {required && placeholder && (
              <input
                className="pickerValidation"
                aria-hidden="true"
                tabIndex={-1}
                required
                disabled={disabled}
                value={value}
                onChange={() => {}}
                onInvalid={(e) => {
                  e.preventDefault();
                  if (
                    e.currentTarget.form?.querySelector(
                      "input:invalid,textarea:invalid",
                    ) !== e.currentTarget
                  )
                    return;
                  trigger.current?.focus();
                  highlight(0);
                }}
              />
            )}
            <button
              {...props}
              ref={trigger}
              type="button"
              data-value={value}
              onClick={(e) => {
                e.currentTarget.focus({ preventScroll: true });
                highlight(open ? -1 : selected);
              }}
            >
              {Icon && <Icon size={18} aria-hidden />}
              <span>{current?.label ?? placeholder ?? value}</span>
              <ChevronDown size={18} aria-hidden />
            </button>
          </>
        )}
        <ul
          ref={list}
          id={id + "-list"}
          role="listbox"
          aria-label={label}
          hidden={!open}
          onMouseDown={(e) => e.preventDefault()}
        >
          {entries.map(({ value: key, label: title, detail }, index) => {
            const ItemIcon = Object.hasOwn(icons, key) ? icons[key] : null;
            return (
              <li
                key={key}
                role="option"
                id={id + "-" + index}
                aria-selected={value === key}
                data-active={active === index}
                data-value={key}
                onClick={() => choose(index)}
              >
                {ItemIcon && <ItemIcon size={17} aria-hidden />}
                <span>
                  {title}
                  {detail && <small>{detail}</small>}
                </span>
                {value === key && <Check size={17} aria-hidden />}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
