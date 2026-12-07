"use client";

import { useEffect, useState } from "react";

export function SolvedBadge({ solved, slug }: { solved: boolean; slug: string }) {
  const [accepted, setAccepted] = useState(solved);

  useEffect(() => {
    setAccepted(solved);
  }, [solved]);

  useEffect(() => {
    function onAccepted(event: Event) {
      if ((event as CustomEvent<string>).detail === slug) setAccepted(true);
    }
    window.addEventListener("codestart-accepted", onAccepted);
    return () => window.removeEventListener("codestart-accepted", onAccepted);
  }, [slug]);

  return accepted ? <div className="badge badge-success">Solved</div> : <div className="badge badge-warning">Unsolved</div>;
}
