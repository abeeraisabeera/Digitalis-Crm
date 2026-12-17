import { DateField, toDateInputValue } from "@/components/ui/date-field";
import { IconSelect } from "@/components/ui/icon-select";
import { coldStatusSelectOptions } from "@/lib/cold-status";

export type ColdProspectFormValues = {
  businessName?: string | null;
  contactName?: string | null;
  email?: string | null;
  phone?: string | null;
  domain?: string | null;
  website?: string | null;
  linkedinUrl?: string | null;
  industry?: string | null;
  businessDetails?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  rawAddress?: string | null;
  outreachStatus?: string | null;
  lastContactedAt?: Date | string | null;
  source?: string | null;
};

export function ColdProspectFields({
  values,
  idPrefix = "",
}: {
  values?: ColdProspectFormValues;
  idPrefix?: string;
}) {
  const id = (name: string) => `${idPrefix}${name}`;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm font-medium sm:col-span-2">
        Business name
        <input
          id={id("businessName")}
          name="businessName"
          required
          defaultValue={values?.businessName ?? ""}
          className="input-field mt-1.5"
        />
      </label>
      <label className="block text-sm font-medium">
        Contact person
        <input
          id={id("contactName")}
          name="contactName"
          defaultValue={values?.contactName ?? ""}
          className="input-field mt-1.5"
        />
      </label>
      <label className="block text-sm font-medium">
        Email
        <input
          id={id("email")}
          name="email"
          type="email"
          defaultValue={values?.email ?? ""}
          className="input-field mt-1.5"
        />
      </label>
      <label className="block text-sm font-medium">
        Phone
        <input
          id={id("phone")}
          name="phone"
          defaultValue={values?.phone ?? ""}
          className="input-field mt-1.5"
        />
      </label>
      <label className="block text-sm font-medium">
        Domain
        <input
          id={id("domain")}
          name="domain"
          defaultValue={values?.domain ?? ""}
          className="input-field mt-1.5"
        />
      </label>
      <label className="block text-sm font-medium">
        Website
        <input
          id={id("website")}
          name="website"
          defaultValue={values?.website ?? ""}
          className="input-field mt-1.5"
        />
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        LinkedIn
        <input
          id={id("linkedinUrl")}
          name="linkedinUrl"
          defaultValue={values?.linkedinUrl ?? ""}
          className="input-field mt-1.5"
        />
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        Industry / category
        <input
          id={id("industry")}
          name="industry"
          defaultValue={values?.industry ?? ""}
          className="input-field mt-1.5"
        />
      </label>
      <label className="block text-sm font-medium">
        City
        <input
          id={id("city")}
          name="city"
          defaultValue={values?.city ?? ""}
          className="input-field mt-1.5"
        />
      </label>
      <label className="block text-sm font-medium">
        State
        <input
          id={id("state")}
          name="state"
          defaultValue={values?.state ?? ""}
          className="input-field mt-1.5"
        />
      </label>
      <label className="block text-sm font-medium">
        Country
        <input
          id={id("country")}
          name="country"
          defaultValue={values?.country ?? ""}
          className="input-field mt-1.5"
        />
      </label>
      <label className="block text-sm font-medium">
        Address
        <input
          id={id("rawAddress")}
          name="rawAddress"
          defaultValue={values?.rawAddress ?? ""}
          className="input-field mt-1.5"
        />
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        Details / notes
        <textarea
          id={id("businessDetails")}
          name="businessDetails"
          rows={3}
          defaultValue={values?.businessDetails ?? ""}
          className="input-field mt-1.5"
        />
      </label>
      <label className="block text-sm font-medium">
        Outreach status
        <IconSelect
          name="outreachStatus"
          defaultValue={values?.outreachStatus ?? "Invite Sent"}
          className="mt-1.5"
          icon="Mail"
          iconMap="coldStatus"
          aria-label="Outreach status"
        >
          {coldStatusSelectOptions.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </IconSelect>
      </label>
      <DateField
        name="lastContactedDate"
        label="Last contacted"
        defaultValue={toDateInputValue(values?.lastContactedAt)}
      />
      <label className="block text-sm font-medium sm:col-span-2">
        Source
        <input
          id={id("source")}
          name="source"
          defaultValue={values?.source ?? "manual"}
          className="input-field mt-1.5"
        />
      </label>
    </div>
  );
}
