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

export function StaffPicker({
  name,
  label,
  options,
  required = false,
  value,
  onChange,
  disabled,
}: {
  name: string;
  label: string;
  options: string[];
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [active, highlight] = useState(-1);
  const open = active >= 0;
  const selected = Math.max(0, options.indexOf(value));
  const Icon = icons[value] ?? Inbox;

  useLayoutEffect(() => {
    if (!open) return;
    const button = trigger.current!,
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
      menu.style.maxHeight = Math.max(88, flip ? above : below) + "px";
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
  }, [open]);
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
    onChange(options[index]);
    highlight(-1);
    trigger.current?.focus({ preventScroll: true });
  }
  function keyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const last = options.length - 1;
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

  return (
    <div className="pickerField">
      <label id={id + "-label"} htmlFor={id}>
        {label}
        {required && (
          <span aria-hidden className="required">
            {" "}
            *
          </span>
        )}
      </label>
      <input type="hidden" name={name} value={value} />
      <div className="staffPicker">
        <button
          ref={trigger}
          id={id}
          type="button"
          role="combobox"
          aria-labelledby={id + "-label"}
          aria-expanded={open}
          aria-controls={id + "-list"}
          aria-activedescendant={open ? id + "-" + active : undefined}
          disabled={disabled}
          onClick={(e) => {
            e.currentTarget.focus({ preventScroll: true });
            highlight(open ? -1 : selected);
          }}
          onKeyDown={keyDown}
          onBlur={() => highlight(-1)}
        >
          <Icon size={18} aria-hidden />
          {value}
          <ChevronDown size={18} aria-hidden />
        </button>
        <ul
          ref={list}
          id={id + "-list"}
          role="listbox"
          aria-labelledby={id + "-label"}
          hidden={!open}
          onMouseDown={(e) => e.preventDefault()}
        >
          {options.map((name, index) => {
            const ItemIcon = icons[name] ?? Inbox;
            return (
              <li
                role="option"
                key={name}
                id={id + "-" + index}
                aria-selected={value === name}
                data-active={active === index}
                data-value={name}
                onClick={() => choose(index)}
              >
                <ItemIcon size={17} aria-hidden />
                {name}
                {value === name && <Check size={17} aria-hidden />}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
