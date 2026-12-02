import { useState } from "react";

import { Card, EmptyState, fieldClass, ResultNotice } from "@/components/library-ui";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoney } from "@/lib/format";
import { recordFinePayment } from "@/lib/library-logic";
import { useAction, useLibrary } from "@/lib/library-store";

export function MemberFines() {
  const { data, today } = useLibrary();
  const { result, act } = useAction();
  const [memberId, setMemberId] = useState("");

  const members = data.users.filter((u) => u.role === "member").sort((a, b) => a.name.localeCompare(b.name));
  const fines = data.fines.filter((f) => f.status === "Unpaid" && (!memberId || f.memberId === memberId));
  const member = (id: string) => data.users.find((u) => u.id === id);
  const bookTitle = (loanId: string) => {
    const loan = data.loans.find((l) => l.id === loanId);
    return data.books.find((b) => b.id === loan?.bookId)?.title ?? "Removed book";
  };

  return (
    <section aria-labelledby="fines-heading" className="space-y-4">
      <div>
        <h2 id="fines-heading" className="text-2xl font-semibold">
          Member Fines
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Unpaid fines. Record a payment after the member pays at the desk.
        </p>
      </div>

      <div className="max-w-sm">
        <Label htmlFor="fines-member">Member</Label>
        <select
          id="fines-member"
          className={`${fieldClass} mt-1.5 h-9`}
          value={memberId}
          onChange={(event) => setMemberId(event.target.value)}
        >
          <option value="">All members</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({m.universityId})
            </option>
          ))}
        </select>
      </div>

      <ResultNotice result={result} />

      {fines.length === 0 ? (
        <EmptyState>{memberId ? "This member has no unpaid fines." : "There are no unpaid fines."}</EmptyState>
      ) : (
        <Card className="overflow-x-auto p-0 sm:p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Book</TableHead>
                <TableHead>Overdue days</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fines.map((fine) => (
                <TableRow key={fine.id}>
                  <TableCell className="min-w-36 font-medium">
                    {member(fine.memberId)?.name}
                    <span className="block text-xs font-normal text-muted-foreground">
                      {member(fine.memberId)?.universityId}
                    </span>
                  </TableCell>
                  <TableCell className="min-w-44">{bookTitle(fine.loanId)}</TableCell>
                  <TableCell>{fine.overdueDays}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatMoney(fine.amount)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      aria-label={`Record payment for ${member(fine.memberId)?.name ?? "member"}`}
                      onClick={() => act((d) => recordFinePayment(d, fine.id, today))}
                    >
                      Record payment
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </section>
  );
}
