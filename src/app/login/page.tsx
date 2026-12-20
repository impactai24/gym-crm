import { redirect } from "next/navigation";
import { authProblem, getSession } from "@/lib/auth";
import LoginForm from "./login-form";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

const BLOCKED: Record<string, string> = {
  suspended: "This gym's account is paused. Contact your Gym Manager admin.",
  disabled: "This login has been turned off. Contact your Gym Manager admin.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ blocked?: string }> }) {
  const { session } = await getSession();
  if (session) redirect(session.kind === "super" && !session.gym ? "/admin" : "/");
  const { blocked } = await searchParams;
  return <LoginForm setupProblem={authProblem()} notice={(blocked && BLOCKED[blocked]) || ""} />;
}
