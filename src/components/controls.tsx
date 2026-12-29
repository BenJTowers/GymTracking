"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
  type FormHTMLAttributes,
  type ButtonHTMLAttributes,
} from "react";
import { useRouter } from "next/navigation";
import { Check, LoaderCircle, X, WifiOff } from "lucide-react";
import type { Mutation, ActionResult } from "@/lib/data";
import { clockText } from "@/lib/session";

const Busy = createContext(false);
const Close = createContext<() => void>(() => {});
export function Submit({
  children,
  className = "btn primary",
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  const busy = useContext(Busy);
  return (
    <button type="submit" disabled={disabled || busy} aria-busy={busy} className={className} {...props}>
      {busy ? <LoaderCircle aria-label="Saving" className="spin" /> : children}
    </button>
  );
}
export function useMutation(action: Mutation) {
  const router = useRouter();
  const lock = useRef(false);
  const [error, setError] = useState("");
  const [pending, transition] = useTransition();
  function run(data: FormData, success?: (result: ActionResult) => void) {
    if (lock.current || pending) return;
    if (!navigator.onLine) {
      setError("You’re offline. Reconnect and try again.");
      return;
    }
    lock.current = true;
    setError("");
    transition(async () => {
      try {
        const result = await action(data);
        if (result.go) {
          if (result.reload) window.location.replace(result.go);
          else {
            router.replace(result.go);
            router.refresh();
          }
          return;
        }
        if (result.error) {
          setError(result.error);
          if (result.conflict) router.refresh();
          return;
        }
        success?.(result);
        if (result.message)
          window.dispatchEvent(new CustomEvent("gym-saved", { detail: result.message }));
        router.refresh();
      } catch {
        setError("Save unconfirmed. Check your connection and retry.");
      } finally {
        lock.current = false;
      }
    });
  }
  return { pending, error, run, setError };
}
type Props = Omit<FormHTMLAttributes<HTMLFormElement>, "action" | "onSubmit"> & {
  action: Mutation;
  fields?: Record<string, string>;
  onSaved?: () => void;
  prepare?: (data: FormData) => void;
};
export function Form({ action, fields, children, onSaved, prepare, ...props }: Props) {
  const { pending, error, run } = useMutation(action);
  const close = useContext(Close);
  return (
    <form
      {...props}
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
        prepare?.(form);
        run(form, () => {
          onSaved?.();
          close();
        });
      }}
    >
      {Object.entries(fields ?? {}).map(([name, value]) => (
        <input type="hidden" name={name} value={value} key={name} />
      ))}
      <Busy.Provider value={pending}>{children}</Busy.Provider>
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

export function Sheet({
  title,
  label,
  trigger,
  children,
  className = "icon-btn",
  onOpen,
}: {
  title: string;
  label?: string;
  trigger: ReactNode;
  children: ReactNode;
  className?: string;
  onOpen?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => ref.current?.close();
  return (
    <>
      <button
        type="button"
        aria-label={label}
        className={className}
        aria-haspopup="dialog"
        onClick={() => {
          onOpen?.();
          setOpen(true);
          ref.current?.showModal();
        }}
      >
        {trigger}
      </button>
      <dialog
        aria-label={title}
        className="sheet"
        ref={ref}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === ref.current) close();
        }}
      >
        <div className="sheet-content">
          <div className="between mb-4">
            <h2>{title}</h2>
            <button className="icon-btn" type="button" aria-label="Close" onClick={close}>
              <X />
            </button>
          </div>
          {open && <Close.Provider value={close}>{children}</Close.Provider>}
        </div>
      </dialog>
    </>
  );
}
export function Confirm({
  label,
  title,
  detail,
  action,
  fields,
  children,
  className = "btn danger",
}: {
  label: string;
  title: string;
  detail: string;
  action: Mutation;
  fields: Record<string, string>;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Sheet title={title} label={label} trigger={children ?? label} className={className}>
      <p className="muted mb-5">{detail}</p>
      <Form action={action} fields={{ ...fields, confirm: "yes" }}>
        <Submit className="btn danger full">{label}</Submit>
      </Form>
    </Sheet>
  );
}
export function Elapsed({ from }: { from: string }) {
  const [time, setTime] = useState("—:—");
  useEffect(() => {
    function update() {
      setTime(clockText((Date.now() - Date.parse(from)) / 1000));
    }
    const interval = setInterval(update, 1000);
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", update);
    };
  }, [from]);
  return (
    <time className="tabular" dateTime={from}>
      {time}
    </time>
  );
}
// Safari can shrink the visual viewport while leaving the layout viewport
// unchanged. Keep the sheet above the keyboard and the save button in reach.
function useKeyboardViewport() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;
    let frame = 0;
    function clear() {
      root.removeAttribute("data-keyboard");
      root.style.removeProperty("--keyboard");
      root.style.removeProperty("--visible-height");
    }
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const field = document.activeElement;
        if (
          !field?.matches("input:not([type=range]),textarea") ||
          viewport.scale !== 1 ||
          innerWidth >= 760
        ) {
          clear();
          return;
        }
        const covered = Math.max(0, innerHeight - viewport.height - viewport.offsetTop);
        root.toggleAttribute("data-keyboard", covered > 100 || viewport.height < 500);
        root.style.setProperty("--keyboard", covered + "px");
        root.style.setProperty("--visible-height", viewport.height + "px");
        const entry = field.closest(".entry");
        const target = entry && entry.clientHeight + 16 < viewport.height ? entry : field;
        const bounds = target.getBoundingClientRect();
        const top = viewport.offsetTop;
        if (bounds.top < top + 6 || bounds.bottom > top + viewport.height - 6) {
          target.scrollIntoView({ block: "center" });
        }
      });
    };
    viewport.addEventListener("resize", update);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", update);
    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener("resize", update);
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", update);
      clear();
    };
  }, []);
}
export function Feedback() {
  useKeyboardViewport();
  const [text, setText] = useState("");
  const [offline, setOffline] = useState(false);
  const router = useRouter();
  useEffect(() => {
    let timer: number;
    function notify(e: Event) {
      setText((e as CustomEvent).detail);
      clearTimeout(timer);
      timer = window.setTimeout(() => setText(""), 1900);
    }
    function online() {
      setOffline(!navigator.onLine);
    }
    function restore(e: PageTransitionEvent) {
      if (e.persisted) router.refresh();
    }
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const cookie = "gym-zone=" + encodeURIComponent(zone);
    if (zone && !document.cookie.split("; ").includes(cookie)) {
      document.cookie = cookie + "; Max-Age=31536000; Path=/; SameSite=Lax";
      if (document.cookie.includes(cookie)) router.refresh();
    }
    online();
    window.addEventListener("gym-saved", notify);
    window.addEventListener("pageshow", restore);
    window.addEventListener("online", online);
    window.addEventListener("offline", online);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("gym-saved", notify);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("online", online);
      window.removeEventListener("offline", online);
    };
  }, [router]);
  return (
    <div role="status" aria-live="polite" className="feedback">
      {offline ? (
        <span>
          <WifiOff /> Offline · Reconnect to save
        </span>
      ) : text ? (
        <span>
          <Check />
          {text}
        </span>
      ) : null}
    </div>
  );
}
