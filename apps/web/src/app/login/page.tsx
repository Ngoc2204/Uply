import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <AuthShell
      title="Log in to your workspace."
      copy="Continue where you left off and see the latest state of every monitor."
    >
      <AuthForm mode="login" />
    </AuthShell>
  );
}
