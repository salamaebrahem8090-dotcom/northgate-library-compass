import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { BookMarked, RefreshCw, Search } from "lucide-react";
import { useState } from "react";

import { BookCover, Card, Page } from "@/components/library-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLibrary } from "@/lib/library-store";

const DESCRIPTION =
  "Search the Northgate University Library catalog, see what is available, and borrow, renew or reserve books.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Northgate University Library" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Northgate University Library" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const SERVICES = [
  {
    icon: Search,
    title: "Search the catalog",
    text: "Find books by title, author, ISBN or category, and see if they are on the shelf.",
  },
  {
    icon: RefreshCw,
    title: "Borrow and renew",
    text: "See your loans and due dates, and renew a book when no one else is waiting for it.",
  },
  {
    icon: BookMarked,
    title: "Reserve a book",
    text: "Join the waiting list for a borrowed book. We tell you here when it is ready.",
  },
];

function Index() {
  const { data, currentUser, ready } = useLibrary();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const featured = data.books.slice(0, 6);

  return (
    <>
      <section className="border-b bg-card">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:py-24">
          <p className="text-sm font-medium uppercase tracking-widest text-brown">Welcome</p>
          <h1 className="mt-3 text-4xl font-semibold leading-tight text-primary sm:text-5xl">
            Northgate University Library
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
            Search our collection, check what is available, and keep track of the books you borrow.
          </p>

          <form
            role="search"
            className="mx-auto mt-8 flex max-w-xl gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const q = query.trim();
              void navigate({ to: "/catalog", search: q ? { q } : {} });
            }}
          >
            <Input
              type="search"
              aria-label="Search the catalog"
              placeholder="Search by title, author, ISBN or category"
              className="h-11 bg-background"
              maxLength={100}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <Button type="submit" className="h-11 px-5">
              <Search aria-hidden /> Search
            </Button>
          </form>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm">
            <Link to="/catalog" className="font-medium text-primary underline underline-offset-4">
              Browse the full catalog
            </Link>
            {ready && !currentUser && (
              <>
                <Link to="/login" className="text-foreground/80 underline underline-offset-4">
                  Login
                </Link>
                <Link to="/register" className="text-foreground/80 underline underline-offset-4">
                  Register
                </Link>
              </>
            )}
            {ready && currentUser?.role === "member" && (
              <Link to="/my-borrows" className="text-foreground/80 underline underline-offset-4">
                Go to My Borrows
              </Link>
            )}
            {ready && currentUser?.role === "librarian" && (
              <Link to="/dashboard" className="text-foreground/80 underline underline-offset-4">
                Go to the Dashboard
              </Link>
            )}
          </div>
        </div>
      </section>

      <Page>
        <section className="grid gap-5 md:grid-cols-3">
          {SERVICES.map((service) => (
            <Card key={service.title}>
              <service.icon className="size-6 text-gold" aria-hidden />
              <h2 className="mt-3 text-xl font-semibold">{service.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{service.text}</p>
            </Card>
          ))}
        </section>

        <section className="mt-16">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl font-semibold text-primary">From our shelves</h2>
            <Link to="/catalog" className="text-sm font-medium text-primary underline underline-offset-4">
              See all books
            </Link>
          </div>
          <ul className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
            {featured.map((book) => (
              <li key={book.id}>
                <Link
                  to="/books/$bookId"
                  params={{ bookId: book.id }}
                  aria-label={`${book.title} by ${book.author}`}
                  className="block rounded-sm transition-opacity hover:opacity-90"
                >
                  <BookCover book={book} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </Page>
    </>
  );
}
