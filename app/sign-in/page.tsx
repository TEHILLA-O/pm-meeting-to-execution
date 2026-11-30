import type { Metadata } from "next";
import { SignInForm } from "@/components/sign-in-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to change meetings, tasks, and follow up drafts.",
};

export default function SignInPage() {
  return <SignInForm />;
}
