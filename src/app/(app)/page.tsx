import { requireUser } from "@/lib/auth";
import { Card, EmptyState, PageHeader } from "@/components/ui";

// The coach's trainees. Empty in stage 1: the trainee screens move here in stage 2.
export default async function TraineesPage() {
  await requireUser();
  return (
    <>
      <PageHeader title="המתאמנים שלי" />
      <Card>
        <EmptyState>עוד אין מתאמנים</EmptyState>
      </Card>
    </>
  );
}
