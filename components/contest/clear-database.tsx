"use client";

import { useState } from "react";

const CONFIRMATION = "CodeStart";

export function ClearDatabase() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const confirmed = typed === CONFIRMATION;

  function close() {
    if (pending) return;
    setOpen(false);
    setTyped("");
  }

  async function clear() {
    if (!confirmed) return;
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/clear", { method: "POST" });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setMessage(data.error || "Could not clear the database.");
        setPending(false);
        return;
      }
      window.location.href = "/admin";
    } catch {
      setMessage("Could not clear the database.");
      setPending(false);
    }
  }

  return (
    <>
      <button className="btn btn-error btn-sm" type="button" onClick={() => { setTyped(""); setOpen(true); }}>
        Clear database
      </button>
      {message ? <p className="text-sm">{message}</p> : null}
      {open ? (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="text-lg font-semibold">Clear database</h3>
            <p className="py-3 text-sm">This permanently deletes every contestant and every submission.</p>
            <label className="flex flex-col gap-1 text-sm">
              To confirm, type <span className="font-mono font-semibold">{CONFIRMATION}</span>
              <input
                className="input w-full font-mono"
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            <div className="modal-action">
              <button className="btn" type="button" onClick={close} disabled={pending}>
                Cancel
              </button>
              <button className="btn btn-error" type="button" onClick={() => void clear()} disabled={pending || !confirmed}>
                {pending ? "Clearing…" : "Clear database"}
              </button>
            </div>
          </div>
          <button className="modal-backdrop" type="button" aria-label="Close" onClick={close} disabled={pending} />
        </div>
      ) : null}
    </>
  );
}
