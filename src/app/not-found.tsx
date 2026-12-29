import Link from "next/link";
export default function Missing() {
  return (
    <main className="narrow center-state">
      <h1>Page unavailable</h1>
      <p className="muted">This link may be out of date.</p>
      <Link className="btn primary" href="/dashboard">
        Back to Home
      </Link>
    </main>
  );
}
