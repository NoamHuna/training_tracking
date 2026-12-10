import Link from "next/link";
import { ConfirmRemove } from "@/components/ConfirmRemove";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { deleteTrainee } from "./actions";
import { AddTraineeForm } from "./AddTraineeForm";

// The signed-in coach's trainees (only their own).
export default async function TraineesPage() {
  const user = await requireUser();
  const trainees = await prisma.trainee.findMany({ where: { coachId: user.id }, orderBy: { createdAt: "asc" } });
  return (
    <>
      <PageHeader title="המתאמנים שלי" />
      <div className="space-y-6">
        <Card title="הוסף מתאמן">
          <AddTraineeForm />
        </Card>
        <Card>
          {trainees.length === 0 ? (
            <EmptyState>אין מתאמנים עדיין</EmptyState>
          ) : (
            <ul className="-my-3 divide-y divide-gray-100">
              {trainees.map((t) => (
                <li key={t.id} className="flex items-center gap-3 py-3">
                  <Link href={`/trainees/${t.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
                      {t.name.charAt(0)}
                    </span>
                    <span className="truncate font-medium text-gray-900">{t.name}</span>
                    <span className="ms-auto text-xl text-gray-400" aria-hidden>
                      ←
                    </span>
                  </Link>
                  <ConfirmRemove remove={deleteTrainee.bind(null, t.id)} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
