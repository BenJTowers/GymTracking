"use client";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
export default function ErrorScreen({ reset }: { reset: () => void }) {
  return (
    <main className="narrow center-state">
      <h1>Couldn’t load this page</h1>
      <p className="muted">Check your connection and try again. Saved sets stay in your training log.</p>
      <button
        className="btn primary"
        onClick={() => {
          reset();
          window.location.reload();
        }}
      >
        <RefreshCw />
        Try again
      </button>
      <Link className="link" href="/dashboard">
        Back to Home
      </Link>
    </main>
  );
}
