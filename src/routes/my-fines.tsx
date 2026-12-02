import { createFileRoute } from "@tanstack/react-router";

import { Card, EmptyState, Notice, Page, PageTitle, RoleGate, StatusBadge } from "@/components/library-ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoney } from "@/lib/format";
import { useLibrary } from "@/lib/library-store";

const DESCRIPTION = "Your library fines at Northgate University Library.";

export const Route = createFileRoute("/my-fines")({
  head: () => ({
    meta: [
      { title: "My Fines — Northgate University Library" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "My Fines — Northgate University Library" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <RoleGate allow="member">
      <MyFines />
    </RoleGate>
  ),
});

function MyFines() {
  const { data, currentUser } = useLibrary();
  if (!currentUser) return null;

  const fines = data.fines
    .filter((f) => f.memberId === currentUser.id)
    .sort((a, b) => (a.status === b.status ? 0 : a.status === "Unpaid" ? -1 : 1));
  const unpaid = fines.filter((f) => f.status === "Unpaid").reduce((sum, f) => sum + f.amount, 0);
  const bookTitle = (loanId: string) => {
    const loan = data.loans.find((l) => l.id === loanId);
    return data.books.find((b) => b.id === loan?.bookId)?.title ?? "Removed book";
  };

  return (
    <Page>
      <PageTitle
        title="My Fines"
        intro="A fine is added for each day a book is late. It stops growing when you return the book."
      />

      <div className="mb-6">
        {unpaid > 0 ? (
          <Notice tone="error">
            You owe {formatMoney(unpaid)}. Please pay at the library desk. You cannot borrow books until it is
            paid.
          </Notice>
        ) : (
          <Notice tone="success">You have no unpaid fines.</Notice>
        )}
      </div>

      {fines.length === 0 ? (
        <EmptyState>You have never had a fine. Thank you for returning your books on time.</EmptyState>
      ) : (
        <Card className="overflow-x-auto p-0 sm:p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Book</TableHead>
                <TableHead>Overdue days</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fines.map((fine) => (
                <TableRow key={fine.id}>
                  <TableCell className="min-w-44 font-medium">{bookTitle(fine.loanId)}</TableCell>
                  <TableCell>{fine.overdueDays}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatMoney(fine.amount)}</TableCell>
                  <TableCell>
                    <StatusBadge status={fine.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </Page>
  );
}
