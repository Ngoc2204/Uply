import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your workspace."
      copy="Set up a secure account now. You can add your first website from the dashboard next."
    >
      <AuthForm mode="register" />
    </AuthShell>
  );
}
