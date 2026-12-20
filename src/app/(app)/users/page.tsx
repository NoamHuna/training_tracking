import { Card, PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { approveRequest, deleteUser, rejectRequest } from "./actions";
import { AddUserForm } from "./AddUserForm";
import { SetPasswordForm } from "./SetPasswordForm";
import { ConfirmRemove } from "@/components/ConfirmRemove";

const primary = "rounded-md bg-blue-600 px-3 py-1 text-sm font-medium text-white";
const secondary = "rounded-md border border-blue-300 bg-white px-3 py-1 text-sm text-blue-800 hover:bg-blue-50";

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

// Admins only: the coaches who can sign in, adding a coach, and join requests.
export default async function UsersPage() {
  const me = await requireAdmin();
  const [users, requests] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.accessRequest.findMany({ orderBy: { createdAt: "asc" } }),
  ]);

  return (
    <>
      <PageHeader title="משתמשים" />
      <div className="space-y-6">
        {requests.length > 0 && (
          <Card title="בקשות הצטרפות">
            <ul className="divide-y divide-gray-100">
              {requests.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="font-medium text-gray-900">{r.name}</p>
                    <p className="text-sm text-gray-500">
                      <span dir="ltr">{r.email}</span> · {formatDate(r.createdAt)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <form action={approveRequest.bind(null, r.id)}>
                      <button type="submit" className={primary}>
                        אישור
                      </button>
                    </form>
                    <form action={rejectRequest.bind(null, r.id)}>
                      <button type="submit" className={secondary}>
                        דחייה
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card title="הוספת מאמן">
          <AddUserForm />
        </Card>

        <Card title="מאמנים">
          <ul className="divide-y divide-gray-100">
            {users.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="font-medium text-gray-900">
                    {u.name}
                    {u.isAdmin && <span className="ms-2 rounded bg-blue-50 px-2 py-0.5 text-xs text-blue-800">מנהל</span>}
                  </p>
                  <p className="text-sm text-gray-500" dir="ltr">
                    {u.email}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {!u.passwordHash && <span className="text-sm text-red-600">אין סיסמה</span>}
                  <SetPasswordForm userId={u.id} hasPassword={Boolean(u.passwordHash)} />
                  {u.id !== me.id && <ConfirmRemove remove={deleteUser.bind(null, u.id)} />}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
