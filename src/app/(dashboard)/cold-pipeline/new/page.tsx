import Link from "next/link";
import { createColdProspect } from "@/actions/cold-pipeline";
import { MagneticButton } from "@/components/animations";
import { ColdProspectFields } from "@/components/cold/cold-prospect-fields";
import { Topbar } from "@/components/layout/topbar";
import { requireEditor } from "@/lib/permissions";

export default async function NewColdProspectPage() {
  const session = await requireEditor();

  return (
    <>
      <Topbar
        title="New cold prospect"
        subtitle="Add a net-new business to the Cold Pipeline (not Client Book)."
        userName={session.user.name}
      />

      <form
        action={createColdProspect}
        className="panel mx-auto max-w-2xl space-y-4 p-4 sm:p-6"
      >
        <ColdProspectFields />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Link href="/cold-pipeline" className="btn btn-secondary w-full sm:w-auto">
            Cancel
          </Link>
          <MagneticButton type="submit" className="btn btn-primary w-full sm:w-auto">
            Create cold prospect
          </MagneticButton>
        </div>
      </form>
    </>
  );
}
