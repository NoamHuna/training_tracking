import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthFrame, SignInFlow } from "../AuthForms";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getCurrentUser()) redirect("/");
  const { next } = await searchParams;
  return (
    <AuthFrame title="כניסה">
      <SignInFlow next={typeof next === "string" ? next : undefined} />
    </AuthFrame>
  );
}
