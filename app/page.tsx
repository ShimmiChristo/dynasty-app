import Link from "next/link";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <p className={styles.kicker}>Next.js + Prisma + JWT</p>
        <h1 className={styles.title}>Secure Authentication Boilerplate</h1>
        <p className={styles.description}>
          Manual email/password authentication, Prisma ORM with SQLite, and cookie-based JWT sessions.
        </p>

        <div className={styles.actions}>
          <Link href="/signup" className={styles.primary}>
            Create account
          </Link>
          <Link href="/signin" className={styles.secondary}>
            Sign in
          </Link>
        </div>

        <Link className={styles.inlineLink} href="/dashboard">
          Try protected dashboard
        </Link>
      </section>
    </main>
  );
}
