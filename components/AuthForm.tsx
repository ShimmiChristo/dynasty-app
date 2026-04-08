"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import styles from "@/components/AuthForm.module.css";

type AuthMode = "signin" | "signup";

type AuthFormProps = {
  mode: AuthMode;
};

const TEXT = {
  signin: {
    title: "Sign in",
    subtitle: "Enter your credentials to continue.",
    submit: "Sign in",
    alternateCta: "Need an account?",
    alternateLabel: "Create one",
    alternateHref: "/signup",
    endpoint: "/api/auth/login",
  },
  signup: {
    title: "Create account",
    subtitle: "Use a valid email and strong password.",
    submit: "Create account",
    alternateCta: "Already have an account?",
    alternateLabel: "Sign in",
    alternateHref: "/signin",
    endpoint: "/api/auth/register",
  },
} as const;

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const copy = TEXT[mode];

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const nextPath = useMemo(() => {
    const target = searchParams.get("next");
    return target?.startsWith("/") ? target : "/dashboard";
  }, [searchParams]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      const response = await fetch(copy.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        message?: string;
      };

      if (!response.ok) {
        setError(data.message ?? "Authentication failed.");
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1 className={styles.title}>{copy.title}</h1>
        <p className={styles.subtitle}>{copy.subtitle}</p>

        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.label} htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={styles.input}
            placeholder="you@example.com"
          />

          <label className={styles.label} htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            required
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={styles.input}
            placeholder="At least 8 characters"
          />

          {error ? <p className={styles.error}>{error}</p> : null}

          <button className={styles.button} type="submit" disabled={pending}>
            {pending ? "Working..." : copy.submit}
          </button>
        </form>

        <p className={styles.altText}>
          {copy.alternateCta} <Link href={copy.alternateHref}>{copy.alternateLabel}</Link>
        </p>
      </section>
    </main>
  );
}