"use client";
import { useEffect, useRef, useId } from "react";
import { X, Search, BookOpen, LoaderCircle } from "lucide-react";
import type { Member } from "@/lib/types";
import { initials } from "@/lib/utils";
import { isDemo } from "@/lib/supabase";
import Link from "next/link";
export function Avatar({
  member,
  size = "medium",
}: {
  member?: Pick<Member, "first_name" | "last_name" | "avatar_url">;
  size?: "small" | "medium" | "large";
}) {
  const url = member?.avatar_url;
  return (
    <span className={`avatar ${size}`} aria-hidden="true">
      {url &&
      (url.startsWith("https://") ||
        (isDemo && url.startsWith("data:image/"))) ? (
        <img src={url} alt="" />
      ) : (
        initials(member)
      )}
    </span>
  );
}
export function SearchBox({
  value,
  onChange,
  placeholder = "Search…",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="search-box">
      <Search size={18} />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button aria-label="Clear search" onClick={() => onChange("")}>
          <X size={15} />
        </button>
      )}
    </label>
  );
}
export function PageTitle({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions && <div className="heading-actions">{actions}</div>}
    </div>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <BookOpen size={28} />
      <h3>{title}</h3>
      {children && <div>{children}</div>}
    </div>
  );
}
export function Loading() {
  return (
    <div className="empty" role="status">
      <LoaderCircle className="spin" />
      <p>Loading your community…</p>
    </div>
  );
}
export function MemberGate() {
  return (
    <Empty title="Your community starts here">
      <p>
        Sign in to save favourites, connect with members, and join the
        conversation.
      </p>
      <Link className="button primary" href="/login">
        Sign in
      </Link>
    </Empty>
  );
}
export function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal${wide ? " modal-wide" : ""}`}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="modal-inner">
        <div className="modal-heading">
          <h2 id={id}>{title}</h2>
          <button
            className="icon-button"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
export function Confirm({
  title,
  body,
  onConfirm,
  onClose,
  busy = false,
}: {
  title: string;
  body: string;
  onConfirm: () => void;
  onClose: () => void;
  busy?: boolean;
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="modal-copy">{body}</p>
      <div className="form-actions">
        <button className="button" onClick={onClose}>
          Go back
        </button>
        <button disabled={busy} className="button primary" onClick={onConfirm}>
          {busy ? "Saving…" : "Confirm"}
        </button>
      </div>
    </Modal>
  );
}
