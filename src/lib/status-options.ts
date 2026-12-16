import { relationshipStatuses, type RelationshipStatus } from "@/db/schema";

/** Statuses shown in dropdowns — Follow removed (use Fallow). */
export const statusSelectOptions = relationshipStatuses.filter(
  (status) => status !== "Follow",
) as RelationshipStatus[];
