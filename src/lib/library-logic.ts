// The library rules, as pure functions over the data. Each action returns either
// the new data with a confirmation message, or the reason it was refused.
import type {
  Book,
  Fine,
  LibraryData,
  Loan,
  MembershipType,
  Reservation,
  User,
} from "@/data/mock-data";
import { addDays, diffDays, formatDate } from "@/lib/dates";

export type Result =
  { ok: true; data: LibraryData; message: string } | { ok: false; reason: string };

export type LoanStatus = "On time" | "Overdue" | "Returned";
export type BookInput = Omit<Book, "id" | "status">;

const fail = (reason: string): Result => ({ ok: false, reason });
const done = (data: LibraryData, message: string): Result => ({ ok: true, data, message });
const money = (n: number) => Math.round(n * 100) / 100;
const sameId = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

function nextId(prefix: string, items: { id: string }[]): string {
  const max = items.reduce((m, i) => Math.max(m, Number(i.id.slice(prefix.length)) || 0), 0);
  return `${prefix}${max + 1}`;
}

export function loanStatus(loan: Loan, today: string): LoanStatus {
  if (loan.returnDate) return "Returned";
  return diffDays(loan.dueDate, today) > 0 ? "Overdue" : "On time";
}

export function typeOfMember(data: LibraryData, memberId: string): MembershipType | undefined {
  const user = data.users.find((u) => u.id === memberId);
  return (
    data.membershipTypes.find((t) => t.id === user?.membershipTypeId) ??
    data.membershipTypes.find((t) => t.isDefault) ??
    data.membershipTypes[0]
  );
}

export function activeLoans(data: LibraryData, memberId: string): Loan[] {
  return data.loans.filter((l) => l.memberId === memberId && !l.returnDate);
}

/** Open reservations of a book, first come first served. */
export function waitingList(data: LibraryData, bookId: string): Reservation[] {
  return data.reservations
    .filter((r) => r.bookId === bookId && r.status !== "Completed")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function findUser(data: LibraryData, universityId: string, password: string): User | null {
  return (
    data.users.find((u) => sameId(u.universityId, universityId) && u.password === password) ?? null
  );
}

/**
 * The daily job: fine = overdue days x fine rate of the member's type.
 * Running it twice on the same day adds nothing, and a run after missed days
 * charges every missed day. Days are charged at the rate in force when they are added.
 */
export function runDailyJob(data: LibraryData, today: string): LibraryData {
  let fines: Fine[] = data.fines;
  for (const loan of data.loans) {
    if (loan.returnDate) continue;
    const days = diffDays(loan.dueDate, today);
    if (days <= 0) continue;
    const rate = typeOfMember(data, loan.memberId)?.fineRatePerDay ?? 0;
    const existing = fines.find((f) => f.loanId === loan.id);
    if (!existing) {
      fines = [
        ...fines,
        {
          id: nextId("f", fines),
          loanId: loan.id,
          memberId: loan.memberId,
          overdueDays: days,
          amount: money(days * rate),
          status: "Unpaid",
          paymentDate: null,
        },
      ];
    } else if (existing.status === "Unpaid" && days > existing.overdueDays) {
      const extra = days - existing.overdueDays;
      fines = fines.map((f) =>
        f.id === existing.id
          ? { ...f, overdueDays: days, amount: money(f.amount + extra * rate) }
          : f,
      );
    }
  }
  return fines === data.fines ? data : { ...data, fines };
}

// ---------- Membership ----------

export function registerMember(
  data: LibraryData,
  input: { name: string; universityId: string; password: string },
  today: string,
): Result {
  const name = input.name.trim();
  const universityId = input.universityId.trim();
  if (!name || !universityId || !input.password) return fail("Please fill in all the fields.");
  if (name.length > 80) return fail("The name is too long.");
  if (input.password.length < 6) return fail("The password must be at least 6 characters.");
  if (data.users.some((u) => sameId(u.universityId, universityId))) {
    return fail("This university ID is already registered. Please log in instead.");
  }
  const valid = data.validIds.find((v) => sameId(v.universityId, universityId));
  if (!valid) {
    return fail(
      "This university ID is not in the library's list of valid IDs. Please ask the library desk for help.",
    );
  }
  const type = data.membershipTypes.find((t) => t.isDefault) ?? data.membershipTypes[0];
  const user: User = {
    id: nextId("u", data.users),
    name,
    universityId: valid.universityId,
    password: input.password,
    role: "member",
    membershipTypeId: type?.id ?? null,
    createdDate: today,
  };
  return done(
    {
      ...data,
      users: [...data.users, user],
      validIds: data.validIds.map((v) => (v === valid ? { ...v, registered: true } : v)),
    },
    "Your account is ready. Welcome to the library!",
  );
}

// ---------- Reservations ----------

export function reserveBook(
  data: LibraryData,
  memberId: string,
  bookId: string,
  now: string,
): Result {
  const book = data.books.find((b) => b.id === bookId);
  if (!book) return fail("This book was not found.");
  if (book.status === "Available") {
    return fail("This book is available now, so it cannot be reserved. You can borrow it at the library desk.");
  }
  if (activeLoans(data, memberId).some((l) => l.bookId === bookId)) {
    return fail("You already have this book borrowed.");
  }
  if (waitingList(data, bookId).some((r) => r.memberId === memberId)) {
    return fail("You have already reserved this book.");
  }
  const reservation: Reservation = {
    id: nextId("r", data.reservations),
    bookId,
    memberId,
    createdAt: now,
    status: "Waiting",
  };
  const next = { ...data, reservations: [...data.reservations, reservation] };
  const place = waitingList(next, bookId).findIndex((r) => r.id === reservation.id) + 1;
  return done(next, `You reserved \u201C${book.title}\u201D. You are number ${place} in the waiting list.`);
}

// ---------- Borrowing ----------

export function renewLoan(
  data: LibraryData,
  loanId: string,
  memberId: string,
  today: string,
): Result {
  const loan = data.loans.find((l) => l.id === loanId && l.memberId === memberId && !l.returnDate);
  if (!loan) return fail("This loan was not found.");
  if (loanStatus(loan, today) === "Overdue") {
    return fail("This loan is overdue, so it cannot be renewed. Please return the book.");
  }
  if (waitingList(data, loan.bookId).length > 0) {
    return fail("Another member is waiting for this book, so it cannot be renewed.");
  }
  const period = typeOfMember(data, memberId)?.loanPeriodDays ?? 0;
  const dueDate = addDays(loan.dueDate, period);
  return done(
    { ...data, loans: data.loans.map((l) => (l.id === loanId ? { ...l, dueDate } : l)) },
    `Loan renewed. The new due date is ${formatDate(dueDate)}.`,
  );
}

export function issueBook(
  input: LibraryData,
  bookId: string,
  memberId: string,
  today: string,
): Result {
  const data = runDailyJob(input, today);
  const book = data.books.find((b) => b.id === bookId);
  const member = data.users.find((u) => u.id === memberId && u.role === "member");
  if (!book) return fail("Please choose a book.");
  if (!member) return fail("Please choose a member.");
  if (book.status === "Borrowed") return fail("This book is already borrowed.");
  const ready = data.reservations.find((r) => r.bookId === bookId && r.status === "Ready");
  if (book.status === "Ready" && ready?.memberId !== member.id) {
    return fail("This book is held for another member who reserved it first.");
  }
  const type = typeOfMember(data, member.id);
  const limit = type?.borrowingLimit ?? 0;
  if (activeLoans(data, member.id).length >= limit) {
    return fail(`${member.name} has reached the borrowing limit (${limit} books).`);
  }
  if (data.fines.some((f) => f.memberId === member.id && f.status === "Unpaid")) {
    return fail(`${member.name} has an unpaid fine. The fine must be paid first.`);
  }
  const dueDate = addDays(today, type?.loanPeriodDays ?? 0);
  const loan: Loan = {
    id: nextId("l", data.loans),
    bookId,
    memberId: member.id,
    issueDate: today,
    dueDate,
    returnDate: null,
  };
  return done(
    {
      ...data,
      loans: [...data.loans, loan],
      books: data.books.map((b) => (b.id === bookId ? { ...b, status: "Borrowed" } : b)),
      reservations: data.reservations.map((r) =>
        r.id === ready?.id ? { ...r, status: "Completed" } : r,
      ),
    },
    `\u201C${book.title}\u201D was issued to ${member.name}. It is due on ${formatDate(dueDate)}.`,
  );
}

export function returnBook(input: LibraryData, bookId: string, today: string): Result {
  // Bring the fine up to today first; after the return it stops growing.
  const data = runDailyJob(input, today);
  const book = data.books.find((b) => b.id === bookId);
  const loan = data.loans.find((l) => l.bookId === bookId && !l.returnDate);
  if (!book || !loan) return fail("This book is not borrowed.");
  const loans = data.loans.map((l) => (l.id === loan.id ? { ...l, returnDate: today } : l));
  const first = waitingList(data, bookId).find((r) => r.status === "Waiting");
  if (!first) {
    return done(
      {
        ...data,
        loans,
        books: data.books.map((b) => (b.id === bookId ? { ...b, status: "Available" } : b)),
      },
      `\u201C${book.title}\u201D was returned and is available again.`,
    );
  }
  const waiting = data.users.find((u) => u.id === first.memberId);
  return done(
    {
      ...data,
      loans,
      books: data.books.map((b) => (b.id === bookId ? { ...b, status: "Ready" } : b)),
      reservations: data.reservations.map((r) =>
        r.id === first.id ? { ...r, status: "Ready" } : r,
      ),
      notifications: [
        ...data.notifications,
        {
          id: nextId("n", data.notifications),
          memberId: first.memberId,
          reservationId: first.id,
          message: `\u201C${book.title}\u201D is ready for you. Please collect it from the library desk.`,
          read: false,
          createdDate: today,
        },
      ],
    },
    `\u201C${book.title}\u201D was returned. It is now held for ${waiting?.name ?? "the next member"}, who reserved it.`,
  );
}

// ---------- Fines ----------

export function recordFinePayment(data: LibraryData, fineId: string, today: string): Result {
  const fine = data.fines.find((f) => f.id === fineId);
  if (!fine) return fail("This fine was not found.");
  if (fine.status === "Paid") return fail("This fine is already paid.");
  return done(
    {
      ...data,
      fines: data.fines.map((f) =>
        f.id === fineId ? { ...f, status: "Paid", paymentDate: today } : f,
      ),
    },
    "Payment recorded. The fine is now paid.",
  );
}

// ---------- Notifications ----------

export function markNotificationRead(data: LibraryData, notificationId: string): Result {
  return done(
    {
      ...data,
      notifications: data.notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n,
      ),
    },
    "Marked as read.",
  );
}

// ---------- Administration ----------

function cleanBook(data: LibraryData, input: BookInput, ignoreId?: string): BookInput | string {
  const book: BookInput = {
    title: input.title.trim(),
    author: input.author.trim(),
    isbn: input.isbn.replace(/[\s-]/g, ""),
    category: input.category.trim(),
    language: input.language.trim(),
    year: input.year,
  };
  if (!book.title || !book.author || !book.isbn || !book.category || !book.language) {
    return "Please fill in all the fields.";
  }
  if (!/^[0-9Xx]{10,13}$/.test(book.isbn)) return "The ISBN must be 10 or 13 digits.";
  if (!Number.isInteger(book.year) || book.year < 1 || book.year > 2100) {
    return "Please enter a valid year.";
  }
  if (data.books.some((b) => b.isbn === book.isbn && b.id !== ignoreId)) {
    return "Another book already has this ISBN.";
  }
  return book;
}

export function addBook(data: LibraryData, input: BookInput): Result {
  const book = cleanBook(data, input);
  if (typeof book === "string") return fail(book);
  return done(
    { ...data, books: [...data.books, { ...book, id: nextId("b", data.books), status: "Available" }] },
    `\u201C${book.title}\u201D was added to the catalog.`,
  );
}

export function updateBook(data: LibraryData, bookId: string, input: BookInput): Result {
  const book = cleanBook(data, input, bookId);
  if (typeof book === "string") return fail(book);
  return done(
    { ...data, books: data.books.map((b) => (b.id === bookId ? { ...b, ...book } : b)) },
    `\u201C${book.title}\u201D was updated.`,
  );
}

export function removeBook(data: LibraryData, bookId: string): Result {
  const book = data.books.find((b) => b.id === bookId);
  if (!book) return fail("This book was not found.");
  if (book.status === "Borrowed") {
    return fail(`\u201C${book.title}\u201D cannot be removed because it is borrowed.`);
  }
  if (waitingList(data, bookId).length > 0) {
    return fail(`\u201C${book.title}\u201D cannot be removed because it is reserved.`);
  }
  return done(
    { ...data, books: data.books.filter((b) => b.id !== bookId) },
    `\u201C${book.title}\u201D was removed from the catalog.`,
  );
}

export function updatePolicy(
  data: LibraryData,
  typeId: string,
  policy: { borrowingLimit: number; loanPeriodDays: number; fineRatePerDay: number },
): Result {
  const type = data.membershipTypes.find((t) => t.id === typeId);
  if (!type) return fail("This membership type was not found.");
  if (!Number.isInteger(policy.borrowingLimit) || policy.borrowingLimit < 1) {
    return fail("The borrowing limit must be a whole number of 1 or more.");
  }
  if (!Number.isInteger(policy.loanPeriodDays) || policy.loanPeriodDays < 1) {
    return fail("The loan period must be a whole number of days, 1 or more.");
  }
  if (!Number.isFinite(policy.fineRatePerDay) || policy.fineRatePerDay < 0) {
    return fail("The fine rate must be 0 or more.");
  }
  return done(
    {
      ...data,
      membershipTypes: data.membershipTypes.map((t) => (t.id === typeId ? { ...t, ...policy } : t)),
    },
    `The ${type.name} policy was saved. It applies to new loans and new fines.`,
  );
}

export function addValidIds(
  data: LibraryData,
  entries: { universityId: string; studentName: string }[],
): Result {
  const validIds = [...data.validIds];
  let added = 0;
  let skipped = 0;
  for (const entry of entries) {
    const universityId = entry.universityId.trim();
    if (!universityId) continue;
    if (validIds.some((v) => sameId(v.universityId, universityId))) {
      skipped += 1;
      continue;
    }
    validIds.push({ universityId, studentName: entry.studentName.trim(), registered: false });
    added += 1;
  }
  if (added === 0) {
    return fail(skipped > 0 ? "This ID is already in the list." : "Please enter a university ID.");
  }
  const note = skipped > 0 ? ` ${skipped} already in the list ${skipped === 1 ? "was" : "were"} skipped.` : "";
  return done({ ...data, validIds }, `${added} ${added === 1 ? "ID was" : "IDs were"} added.${note}`);
}

export function removeValidId(data: LibraryData, universityId: string): Result {
  const entry = data.validIds.find((v) => v.universityId === universityId);
  if (!entry) return fail("This ID was not found.");
  if (entry.registered || data.users.some((u) => sameId(u.universityId, universityId))) {
    return fail(`${universityId} cannot be removed because a member already registered with it.`);
  }
  return done(
    { ...data, validIds: data.validIds.filter((v) => v !== entry) },
    `${universityId} was removed from the list.`,
  );
}
