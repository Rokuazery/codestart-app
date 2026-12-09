"use client";

import { useState, type FormEvent } from "react";

export function AdminLogin() {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setMessage(data.error || "Could not open the admin view.");
        return;
      }
      window.location.href = "/admin";
    } catch {
      setMessage("Could not open the admin view.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 items-center p-4">
      <form className="flex w-full flex-col gap-3 rounded-box border border-base-300 bg-base-200 p-6" onSubmit={(event) => void submit(event)}>
        <h1 className="text-xl font-semibold">Admin</h1>
        <label className="flex flex-col gap-1 text-sm">
          Admin code
          <input className="input w-full font-mono" value={code} onChange={(event) => setCode(event.target.value)} required />
        </label>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Checking…" : "Open"}
        </button>
        {message ? <p className="text-sm">{message}</p> : null}
      </form>
    </main>
  );
}
