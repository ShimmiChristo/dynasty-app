import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/LogoutButton";
import { getCurrentUserFromSession } from "@/lib/auth";
import styles from "./page.module.css";

export default async function DashboardPage() {
  const user = await getCurrentUserFromSession();

  if (!user) {
    redirect("/signin");
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <p className={styles.kicker}>Protected route</p>
        <h1 className={styles.title}>Dashboard</h1>

        <div className={styles.infoBlock}>
          <p>
            Signed in as <strong>{user.email}</strong>
          </p>
          <p>User ID: {user.id}</p>
          <p>Access check: /api/protected</p>
        </div>

        <LogoutButton className={styles.logoutButton} />
      </section>
    </main>
  );
}