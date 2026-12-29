"use client";
import { useState } from "react";
import { Eye, EyeOff, ArrowRight, Mail, LockKeyhole } from "lucide-react";
import { Form, Submit } from "@/components/controls";
import { signIn } from "./actions";
export function LoginForm({ next }: { next: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <Form
      className="stack login-form"
      action={signIn}
      fields={{ next }}
      prepare={(data) => data.set("zone", Intl.DateTimeFormat().resolvedOptions().timeZone)}
    >
      <div>
        <label htmlFor="email">Email</label>
        <div className="input-wrap">
          <Mail />
          <input
            id="email"
            autoComplete="username"
            name="email"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            type="email"
            maxLength={254}
            placeholder="you@example.com"
            required
          />
        </div>
      </div>
      <div>
        <label htmlFor="password">Password</label>
        <div className="input-wrap">
          <LockKeyhole />
          <input
            id="password"
            type={visible ? "text" : "password"}
            name="password"
            placeholder="Enter password"
            required
            autoComplete="current-password"
            maxLength={1024}
          />
          <button
            className="icon-btn"
            aria-label={visible ? "Hide password" : "Show password"}
            type="button"
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        </div>
      </div>
      <Submit className="btn primary full">
        Sign in <ArrowRight />
      </Submit>
    </Form>
  );
}
