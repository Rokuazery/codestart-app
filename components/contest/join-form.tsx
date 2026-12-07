"use client";

import { useState } from "react";

export function JoinForm() {
  const [name, setName] = useState("");
  const [eventCode, setEventCode] = useState("");
  const [rejoinCode, setRejoinCode] = useState("");
  const [message, setMessage] = useState("");
  const [issuedCode, setIssuedCode] = useState("");
  const [pending, setPending] = useState<"join" | "rejoin" | null>(null);

  async function submit(path: "/api/join" | "/api/rejoin") {
    setPending(path === "/api/join" ? "join" : "rejoin");
    setMessage("");
    setIssuedCode("");
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          path === "/api/join" ? { name, eventCode } : { name, eventCode, rejoinCode },
        ),
      });
      const data = (await response.json()) as { error?: string; rejoinCode?: string };
      if (!response.ok) {
        setMessage(data.error || "Could not join.");
        return;
      }
      if (data.rejoinCode) setIssuedCode(data.rejoinCode);
      else window.location.href = "/problems";
    } catch {
      setMessage("Could not join.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void submit("/api/join");
        }}
      >
        <h1 className="text-lg font-semibold">Join</h1>
        <label className="flex flex-col gap-1 text-sm">
          Name
          <input className="input w-full" value={name} onChange={(event) => setName(event.target.value)} required />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Event code
          <input
            className="input w-full"
            value={eventCode}
            onChange={(event) => setEventCode(event.target.value)}
            required
          />
        </label>
        <button className="btn btn-primary" type="submit" disabled={pending !== null}>
          {pending === "join" ? "Joining…" : "Join"}
        </button>
      </form>

      {issuedCode ? (
        <p className="text-sm">
          Rejoin code: <span className="font-mono">{issuedCode}</span> <span>(Simpan di Notepad)</span>
        </p>
      ) : null}
      {issuedCode ? (
        <a className="btn" href="/problems">
          Continue
        </a>
      ) : null}

      <div className="h-px w-full bg-base-300" />
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void submit("/api/rejoin");
        }}
      >
        <h2 className="text-lg font-semibold">Rejoin</h2>
        <label className="flex flex-col gap-1 text-sm">
          Rejoin code
          <input
            className="input w-full font-mono"
            value={rejoinCode}
            onChange={(event) => setRejoinCode(event.target.value)}
            required
          />
        </label>
        <button className="btn" type="submit" disabled={pending !== null}>
          {pending === "rejoin" ? "Rejoining…" : "Rejoin"}
        </button>
      </form>
      {message ? <p className="text-sm">{message}</p> : null}
    </div>
  );
}
