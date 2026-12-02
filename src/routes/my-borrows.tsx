import { createFileRoute, Link } from "@tanstack/react-router";

import { Card, EmptyState, Page, PageTitle, ResultNotice, RoleGate, StatusBadge } from "@/components/library-ui";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { User } from "@/data/mock-data";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import {
  activeLoans,
  loanStatus,
  markNotificationRead,
  renewLoan,
  typeOfMember,
  waitingList,
} from "@/lib/library-logic";
import { useAction, useLibrary } from "@/lib/library-store";

const DESCRIPTION = "Your current loans, reservations and notifications at Northgate University Library.";

export const Route = createFileRoute("/my-borrows")({
  head: () => ({
    meta: [
      { title: "My Borrows — Northgate University Library" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "My Borrows — Northgate University Library" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <RoleGate allow="member">
      <MyBorrows />
    </RoleGate>
  ),
});

function MyBorrows() {
  const { currentUser } = useLibrary();
  if (!currentUser) return null;
  return <MemberDashboard member={currentUser} />;
}

function MemberDashboard({ member }: { member: User }) {
  const { data, today, run } = useLibrary();
  const { result, act } = useAction();

  const title = (bookId: string) => data.books.find((b) => b.id === bookId)?.title ?? "Removed book";
  const type = typeOfMember(data, member.id);
  const loans = activeLoans(data, member.id).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const notifications = data.notifications
    .filter((n) => n.memberId === member.id)
    .sort((a, b) => b.createdDate.localeCompare(a.createdDate));
  const reservations = data.reservations
    .filter((r) => r.memberId === member.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <Page>
      <PageTitle title="My Borrows" intro={`Welcome back, ${member.name}.`} />

      {type && (
        <dl className="mb-10 grid grid-cols-2 gap-4 rounded-md border bg-card p-5 text-sm shadow-card lg:grid-cols-4">
          {[
            ["Membership", type.name],
            ["Books borrowed", `${loans.length} of ${type.borrowingLimit}`],
            ["Loan period", `${type.loanPeriodDays} days`],
            ["Fine for a late book", `${formatMoney(type.fineRatePerDay)} per day`],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
              <dd className="mt-1 font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <section aria-labelledby="notifications-heading">
        <h2 id="notifications-heading" className="text-2xl font-semibold">
          Notifications{unread > 0 && <span className="text-brown"> ({unread} new)</span>}
        </h2>
        <div className="mt-4">
          {notifications.length === 0 ? (
            <EmptyState>You have no notifications.</EmptyState>
          ) : (
            <ul className="space-y-3">
              {notifications.map((n) => (
                <li
                  key={n.id}
                  className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-md border p-4 ${
                    n.read ? "bg-card" : "border-warning-foreground/30 bg-warning"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm">
                      {!n.read && (
                        <span className="mr-2 rounded-sm bg-brown px-1.5 py-0.5 text-xs font-semibold text-primary-foreground">
                          New
                        </span>
                      )}
                      {n.message}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{formatDate(n.createdDate)}</p>
                  </div>
                  {n.read ? (
                    <span className="text-xs text-muted-foreground">Read</span>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => run((d) => markNotificationRead(d, n.id))}>
                      Mark as read
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section aria-labelledby="loans-heading" className="mt-12">
        <h2 id="loans-heading" className="text-2xl font-semibold">
          Current loans
        </h2>
        <div className="mt-4 space-y-4">
          <ResultNotice result={result} />
          {loans.length === 0 ? (
            <EmptyState>
              You have no books borrowed right now.{" "}
              <Link to="/catalog" className="font-medium text-primary underline underline-offset-4">
                Browse the catalog
              </Link>
            </EmptyState>
          ) : (
            <Card className="overflow-x-auto p-0 sm:p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Book</TableHead>
                    <TableHead>Issue date</TableHead>
                    <TableHead>Due date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loans.map((loan) => (
                    <TableRow key={loan.id}>
                      <TableCell className="min-w-44 font-medium">
                        <Link to="/books/$bookId" params={{ bookId: loan.bookId }} className="hover:underline">
                          {title(loan.bookId)}
                        </Link>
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
                          aria-label={`Renew ${title(loan.bookId)}`}
                          onClick={() => act((d) => renewLoan(d, loan.id, member.id, today))}
                        >
                          Renew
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

      <section aria-labelledby="reservations-heading" className="mt-12">
        <h2 id="reservations-heading" className="text-2xl font-semibold">
          My reservations
        </h2>
        <div className="mt-4">
          {reservations.length === 0 ? (
            <EmptyState>You have no reservations.</EmptyState>
          ) : (
            <Card className="overflow-x-auto p-0 sm:p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Book</TableHead>
                    <TableHead>Reserved on</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reservations.map((r) => {
                    const place = waitingList(data, r.bookId).findIndex((x) => x.id === r.id) + 1;
                    return (
                      <TableRow key={r.id}>
                        <TableCell className="min-w-44 font-medium">
                          <Link to="/books/$bookId" params={{ bookId: r.bookId }} className="hover:underline">
                            {title(r.bookId)}
                          </Link>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">{formatDate(r.createdAt)}</TableCell>
                        <TableCell>
                          <StatusBadge status={r.status} />
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {r.status === "Waiting" && `Number ${place} in the waiting list`}
                          {r.status === "Ready" && "Collect it from the library desk"}
                          {r.status === "Completed" && "You borrowed this book"}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Card>
          )}
        </div>
      </section>
    </Page>
  );
}
