import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { BookCover, Card, Notice, Page, ResultNotice, StatusBadge } from "@/components/library-ui";
import { Button } from "@/components/ui/button";
import { activeLoans, reserveBook, waitingList } from "@/lib/library-logic";
import { useAction, useLibrary } from "@/lib/library-store";

const DESCRIPTION = "Book details and current status at Northgate University Library.";

export const Route = createFileRoute("/books/$bookId")({
  head: () => ({
    meta: [
      { title: "Book details — Northgate University Library" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Book details — Northgate University Library" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BookDetailsPage,
});

const STATUS_TEXT = {
  Available: "This book is on the shelf. Ask at the library desk to borrow it.",
  Borrowed: "This book is borrowed by a member right now.",
  Ready: "This book was returned and is held for the first member in its waiting list.",
};

function BookDetailsPage() {
  const { bookId } = Route.useParams();
  const { data, currentUser, ready } = useLibrary();
  const { result, act } = useAction();
  const book = data.books.find((b) => b.id === bookId);

  const back = (
    <Link to="/catalog" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary">
      <ArrowLeft className="size-4" aria-hidden /> Back to the catalog
    </Link>
  );

  if (!book) {
    return (
      <Page>
        {back}
        <h1 className="mt-6 text-3xl font-semibold text-primary">Book not found</h1>
        <p className="mt-2 text-muted-foreground">This book is not in the catalog.</p>
      </Page>
    );
  }

  const queue = waitingList(data, book.id);
  const member = currentUser?.role === "member" ? currentUser : null;
  const myReservation = member ? queue.find((r) => r.memberId === member.id) : undefined;
  const hasBorrowed = member ? activeLoans(data, member.id).some((l) => l.bookId === book.id) : false;
  const waiting = queue.filter((r) => r.status === "Waiting").length;

  const details = [
    ["Author", book.author],
    ["ISBN", book.isbn],
    ["Category", book.category],
    ["Language", book.language],
    ["Year", String(book.year)],
  ] as const;

  return (
    <Page>
      {back}
      <div className="mt-6 grid gap-8 md:grid-cols-[220px_minmax(0,1fr)]">
        <BookCover book={book} className="mx-auto max-w-[220px] p-5 shadow-card [&_p:first-child]:text-lg" />

        <div>
          <h1 className="text-3xl font-semibold leading-tight text-primary sm:text-4xl">{book.title}</h1>
          <p className="mt-2 text-lg text-muted-foreground">by {book.author}</p>

          <Card className="mt-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-medium">Status</span>
              <StatusBadge status={book.status} />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{STATUS_TEXT[book.status]}</p>
            {waiting > 0 && (
              <p className="mt-1 text-sm text-muted-foreground">
                {waiting} {waiting === 1 ? "member is" : "members are"} waiting for this book.
              </p>
            )}

            <div className="mt-5 space-y-3">
              {ready && member && book.status !== "Available" && !myReservation && !hasBorrowed && (
                <Button onClick={() => act((d) => reserveBook(d, member.id, book.id, new Date().toISOString()))}>
                  Reserve
                </Button>
              )}
              {hasBorrowed && <Notice tone="info">You have this book borrowed now.</Notice>}
              {myReservation?.status === "Ready" && (
                <Notice tone="info">This book is ready for you. Please collect it from the library desk.</Notice>
              )}
              {myReservation?.status === "Waiting" && !result && (
                <Notice tone="info">
                  You reserved this book. You are number {queue.indexOf(myReservation) + 1} in the waiting list.
                </Notice>
              )}
              <ResultNotice result={result} />
              {ready && !currentUser && book.status !== "Available" && (
                <p className="text-sm text-muted-foreground">
                  <Link to="/login" className="font-medium text-primary underline underline-offset-4">
                    Log in
                  </Link>{" "}
                  as a member to reserve this book.
                </p>
              )}
            </div>
          </Card>

          <dl className="mt-6 grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {details.map(([label, value]) => (
              <div key={label} className="border-b pb-3">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
                <dd className="mt-1">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Page>
  );
}
