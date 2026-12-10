import Link from "next/link";
import { ConfirmRemove } from "@/components/ConfirmRemove";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { DAYS, formatMonth, todayYMD } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { getOwnedTrainee } from "@/lib/training";
import { deleteProgram } from "../../actions";
import { AddProgramForm } from "./AddProgramForm";

// One trainee: their monthly programs.
export default async function TraineePage({ params }: PageProps<"/trainees/[traineeId]">) {
  const { traineeId } = await params;
  const user = await requireUser();
  const trainee = await getOwnedTrainee(traineeId, user.id);
  const programs = await prisma.program.findMany({
    where: { traineeId: trainee.id },
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { exercises: true } } },
  });
  // The new program form starts at this month.
  const [year, month] = todayYMD().split("-").map(Number);

  return (
    <>
      <PageHeader title={trainee.name} back={{ href: "/", label: "המתאמנים שלי" }} />
      <div className="space-y-6">
        <AddProgramForm traineeId={trainee.id} month={month} year={year} />
        <Card>
          {programs.length === 0 ? (
            <EmptyState>אין תוכניות עדיין</EmptyState>
          ) : (
            <ul className="-my-3 divide-y divide-gray-100">
              {programs.map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-3">
                  <Link href={`/programs/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="shrink-0 rounded-md bg-blue-50 px-2 py-1 text-sm font-medium text-blue-700">
                      {formatMonth(p.month)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-gray-900">{p.name}</span>
                      <span className="block text-sm text-gray-500">{p._count.exercises} תרגילים</span>
                      {p.weeklyDays.length > 0 && (
                        <span className="block text-sm text-blue-700">{p.weeklyDays.map((d) => DAYS[d]).join(", ")}</span>
                      )}
                    </span>
                    <span className="ms-auto text-xl text-gray-400" aria-hidden>
                      ←
                    </span>
                  </Link>
                  <ConfirmRemove remove={deleteProgram.bind(null, p.id)} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
