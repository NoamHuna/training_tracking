import Link from "next/link";
import { Sidebar } from "@/components/Sidebar";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { signOut } from "../(auth)/actions";

// The main frame of the app: a blue top bar (as in the first version) with the
// menu button, the coach's name and "יציאה", and the page content below.
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  // Waiting join requests, shown next to "משתמשים" for admins.
  const requests = user.isAdmin ? await prisma.accessRequest.count() : 0;
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-14 items-center gap-2 bg-blue-600 px-4 text-white md:px-6">
        <Sidebar isAdmin={user.isAdmin} requests={requests} />
        <Link href="/" className="font-bold">
          מעקב אימונים
        </Link>
        <div className="ms-auto flex min-w-0 items-center gap-3 text-sm">
          <span className="truncate">{user.name}</span>
          <form action={signOut}>
            <button type="submit" className="rounded-md border border-white/60 px-3 py-1 hover:bg-blue-500">
              יציאה
            </button>
          </form>
        </div>
      </header>

      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
