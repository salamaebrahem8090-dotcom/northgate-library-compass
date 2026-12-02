import { useState } from "react";

import { Card, EmptyState, fieldClass, ResultNotice, StatusBadge } from "@/components/library-ui";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "@/lib/dates";
import { issueBook, loanStatus, returnBook } from "@/lib/library-logic";
import { useAction, useLibrary } from "@/lib/library-store";

export function IssueReturn() {
  const { data, today } = useLibrary();
  const issue = useAction();
  const giveBack = useAction();
  const [bookId, setBookId] = useState("");
  const [memberId, setMemberId] = useState("");

  const books = [...data.books].sort((a, b) => a.title.localeCompare(b.title));
  const members = data.users.filter((u) => u.role === "member").sort((a, b) => a.name.localeCompare(b.name));
  const loans = data.loans.filter((l) => !l.returnDate).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const title = (id: string) => data.books.find((b) => b.id === id)?.title ?? "Removed book";
  const member = (id: string) => data.users.find((u) => u.id === id);

  return (
    <div className="space-y-12">
      <section aria-labelledby="issue-heading">
        <h2 id="issue-heading" className="text-2xl font-semibold">
          Issue a book
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          The due date is set from the loan period of the member's type.
        </p>
        <Card className="mt-4">
          <form
            className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end"
            onSubmit={(event) => {
              event.preventDefault();
              const result = issue.act((d) => issueBook(d, bookId, memberId, today));
              if (result.ok) setBookId("");
            }}
          >
            <div>
              <Label htmlFor="issue-book">Book</Label>
              <select
                id="issue-book"
                className={`${fieldClass} mt-1.5 h-9`}
                value={bookId}
                onChange={(event) => setBookId(event.target.value)}
              >
                <option value="">Choose a book</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} ({b.status})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="issue-member">Member</Label>
              <select
                id="issue-member"
                className={`${fieldClass} mt-1.5 h-9`}
                value={memberId}
                onChange={(event) => setMemberId(event.target.value)}
              >
                <option value="">Choose a member</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.universityId})
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit">Issue book</Button>
          </form>
          <div className="mt-4 empty:hidden">
            <ResultNotice result={issue.result} />
          </div>
        </Card>
      </section>

      <section aria-labelledby="return-heading">
        <h2 id="return-heading" className="text-2xl font-semibold">
          Register a return
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          A returned book becomes Available, or Ready for the first member who reserved it.
        </p>
        <div className="mt-4 space-y-4">
          <ResultNotice result={giveBack.result} />
          {loans.length === 0 ? (
            <EmptyState>No books are borrowed right now.</EmptyState>
          ) : (
            <Card className="overflow-x-auto p-0 sm:p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Book</TableHead>
                    <TableHead>Member</TableHead>
                    <TableHead>Issue date</TableHead>
                    <TableHead>Due date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loans.map((loan) => (
                    <TableRow key={loan.id}>
                      <TableCell className="min-w-44 font-medium">{title(loan.bookId)}</TableCell>
                      <TableCell className="min-w-36">
                        {member(loan.memberId)?.name}
                        <span className="block text-xs text-muted-foreground">
                          {member(loan.memberId)?.universityId}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{formatDate(loan.issueDate)}</TableCell>
                      <TableCell className="whitespace-nowrap">{formatDate(loan.dueDate)}</TableCell>
                      <TableCell>
                        <StatusBadge status={loanStatus(loan, today)} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          aria-label={`Register return of ${title(loan.bookId)}`}
                          onClick={() => giveBack.act((d) => returnBook(d, loan.bookId, today))}
                        >
                          Register return
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </div>
      </section>
    </div>
  );
}
