import { redirect } from "next/navigation";
import { getSession, resolvePostLoginRedirect } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  const target = await resolvePostLoginRedirect(session.user);
  redirect(target);
}
