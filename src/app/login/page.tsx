import { Brand } from "@/components/frame";
import { destination } from "@/lib/session";
import { LoginForm } from "./login-form";
export const metadata = { title: "Sign in" };
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return (
    <main className="login">
      <div className="login-inner">
        <Brand />
        <section>
          <h1>Welcome back</h1>
          <p className="muted mt-2 mb-6">Sign in to your training log.</p>
          <LoginForm next={destination((await searchParams).next ?? "")} />
        </section>
      </div>
    </main>
  );
}
