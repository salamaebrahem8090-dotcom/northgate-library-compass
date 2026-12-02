import { Link, useNavigate } from "@tanstack/react-router";
import { BookOpen, Menu, X } from "lucide-react";
import { useState } from "react";

import { useLibrary } from "@/lib/library-store";

const linkClass =
  "rounded-md px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:bg-accent hover:text-foreground";
const activeClass = "text-primary underline decoration-gold decoration-2 underline-offset-8";

function NavLinks({ onNavigate }: { onNavigate: () => void }) {
  const { currentUser, ready, logout } = useLibrary();
  const navigate = useNavigate();
  const role = currentUser?.role ?? "visitor";

  const roleLinks = (
    {
      visitor: [
        { to: "/login", label: "Login" },
        { to: "/register", label: "Register" },
      ],
      member: [
        { to: "/my-borrows", label: "My Borrows" },
        { to: "/my-fines", label: "My Fines" },
      ],
      librarian: [{ to: "/dashboard", label: "Dashboard" }],
    } as const
  )[role];

  return (
    <>
      <Link
        to="/"
        className={linkClass}
        activeProps={{ className: activeClass }}
        activeOptions={{ exact: true }}
        onClick={onNavigate}
      >
        Home
      </Link>
      <Link
        to="/catalog"
        className={linkClass}
        activeProps={{ className: activeClass }}
        onClick={onNavigate}
      >
        Catalog
      </Link>
      {ready &&
        roleLinks.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className={linkClass}
            activeProps={{ className: activeClass }}
            onClick={onNavigate}
          >
            {link.label}
          </Link>
        ))}
      {ready && currentUser && (
        <button
          type="button"
          className={`${linkClass} cursor-pointer text-left`}
          onClick={() => {
            logout();
            onNavigate();
            void navigate({ to: "/" });
          }}
        >
          Logout
        </button>
      )}
    </>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { currentUser, ready } = useLibrary();

  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/" className="flex min-w-0 items-center gap-3" onClick={() => setOpen(false)}>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <BookOpen className="size-5" aria-hidden />
          </span>
          <span className="truncate font-serif text-lg font-semibold text-primary">
            Northgate University Library
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          <NavLinks onNavigate={() => setOpen(false)} />
        </nav>

        <button
          type="button"
          className="shrink-0 cursor-pointer rounded-md p-2 hover:bg-accent md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <nav aria-label="Main" className="flex flex-col border-t px-4 py-2 md:hidden">
          <NavLinks onNavigate={() => setOpen(false)} />
        </nav>
      )}

      {ready && currentUser && (
        <div className="border-t bg-muted/60">
          <p className="mx-auto max-w-6xl px-4 py-1.5 text-xs text-muted-foreground">
            Logged in as <span className="font-medium text-foreground">{currentUser.name}</span> (
            {currentUser.role === "librarian" ? "Librarian" : "Member"})
          </p>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t bg-card">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-3">
        <div>
          <p className="font-serif text-base font-semibold text-primary">
            Northgate University Library
          </p>
          <p className="mt-2 text-muted-foreground">A quiet place to read, study and discover.</p>
        </div>
        <div>
          <p className="font-medium">Opening hours</p>
          <p className="mt-2 text-muted-foreground">Every day, 8:00 AM to 8:00 PM</p>
        </div>
        <div>
          <p className="font-medium">Good to know</p>
          <p className="mt-2 text-muted-foreground">
            Books are issued and returned at the library desk. Fines are paid at the desk too.
          </p>
        </div>
      </div>
    </footer>
  );
}
