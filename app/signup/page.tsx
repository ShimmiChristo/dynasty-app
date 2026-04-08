import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUserFromSession } from "@/lib/auth";

export default async function SignupPage() {
  const user = await getCurrentUserFromSession();

  if (user) {
    redirect("/dashboard");
  }

  return <AuthForm mode="signup" />;
}