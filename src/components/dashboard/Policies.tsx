import { useState } from "react";

import { Card, ResultNotice } from "@/components/library-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MembershipType } from "@/data/mock-data";
import { CURRENCY } from "@/lib/format";
import { updatePolicy } from "@/lib/library-logic";
import { useAction, useLibrary } from "@/lib/library-store";

function PolicyForm({ type }: { type: MembershipType }) {
  const { result, act } = useAction();
  const [values, setValues] = useState({
    borrowingLimit: String(type.borrowingLimit),
    loanPeriodDays: String(type.loanPeriodDays),
    fineRatePerDay: String(type.fineRatePerDay),
  });
  const fields = [
    { key: "borrowingLimit", label: "Borrowing limit (books)" },
    { key: "loanPeriodDays", label: "Loan period (days)" },
    { key: "fineRatePerDay", label: `Fine rate (${CURRENCY} per day)` },
  ] as const;

  return (
    <Card>
      <h3 className="text-xl font-semibold">
        {type.name}
        {type.isDefault && (
          <span className="ml-2 font-sans text-xs font-normal text-muted-foreground">
            Default for new members
          </span>
        )}
      </h3>
      <form
        className="mt-4 space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          act((d) =>
            updatePolicy(d, type.id, {
              borrowingLimit: Number(values.borrowingLimit),
              loanPeriodDays: Number(values.loanPeriodDays),
              fineRatePerDay: Number(values.fineRatePerDay),
            }),
          );
        }}
      >
        <div className="grid gap-4 sm:grid-cols-3">
          {fields.map((field) => (
            <div key={field.key}>
              <Label htmlFor={`${type.id}-${field.key}`}>{field.label}</Label>
              <Input
                id={`${type.id}-${field.key}`}
                className="mt-1.5"
                inputMode="decimal"
                maxLength={6}
                required
                value={values[field.key]}
                onChange={(event) => setValues((v) => ({ ...v, [field.key]: event.target.value }))}
              />
            </div>
          ))}
        </div>
        <ResultNotice result={result} />
        <Button type="submit">Save {type.name} policy</Button>
      </form>
    </Card>
  );
}

export function Policies() {
  const { data } = useLibrary();
  return (
    <section aria-labelledby="policies-heading" className="space-y-4">
      <div>
        <h2 id="policies-heading" className="text-2xl font-semibold">
          Policies
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          A change applies to new loans and new fines from now on.
        </p>
      </div>
      {data.membershipTypes.map((type) => (
        <PolicyForm key={type.id} type={type} />
      ))}
    </section>
  );
}
