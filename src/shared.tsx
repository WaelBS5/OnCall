import { useLayoutEffect, useRef, type ReactNode } from "react";
import { TriangleAlert, X } from "lucide-react";
import { daily, limit, type Attempt } from "./engine";
import type { Incident } from "./incidents";
export const label = (a: Attempt) =>
  a.archive
    ? "Archive #" + daily(a.archive).number
    : a.practice
      ? "Practice"
      : "Daily #" + daily(a.date).number;
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialogBody">
        <div className="row">
          <h2>{title}</h2>
          <button aria-label="Close" className="icon" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Severity({ c }: { c: Incident }) {
  return (
    <span className={"severity s" + c.severity}>
      <TriangleAlert size={14} /> SEV-{c.severity}
    </span>
  );
}
export function Budget({ used }: { used: number }) {
  return (
    <span aria-live="polite" className="budget">
      <span className="ticks">
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} className={i < limit - used ? "lit" : ""} />
        ))}
      </span>
      {limit - used}/6 credits
    </span>
  );
}
export type Props = { a: Attempt; c: Incident };
