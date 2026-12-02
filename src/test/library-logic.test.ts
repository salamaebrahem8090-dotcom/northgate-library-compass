import { describe, expect, it } from "vitest";

import type { LibraryData } from "@/data/mock-data";
import {
  issueBook,
  registerMember,
  removeBook,
  removeValidId,
  renewLoan,
  reserveBook,
  returnBook,
  runDailyJob,
  type Result,
} from "@/lib/library-logic";

const TODAY = "2026-12-02";

function fixture(): LibraryData {
  const member = (n: number, typeId = "t1") => ({
    id: `u${n}`,
    name: `Member ${n}`,
    universityId: `100${n}`,
    password: "secret1",
    role: "member" as const,
    membershipTypeId: typeId,
    createdDate: "2026-01-01",
  });
  const book = (n: number, status: "Available" | "Borrowed" | "Ready") => ({
    id: `b${n}`,
    title: `Book ${n}`,
    author: "Author",
    isbn: `978000000000${n}`,
    category: "Science",
    language: "English",
    year: 2000,
    status,
  });
  return {
    membershipTypes: [
      { id: "t1", name: "Undergraduate", borrowingLimit: 2, loanPeriodDays: 14, fineRatePerDay: 2, isDefault: true },
    ],
    users: [member(1), member(2), member(3)],
    books: [book(1, "Available"), book(2, "Borrowed"), book(3, "Borrowed"), book(4, "Available")],
    loans: [
      { id: "l1", bookId: "b2", memberId: "u1", issueDate: "2026-11-26", dueDate: "2026-12-10", returnDate: null },
      // Due 28 Nov: 4 days overdue on 2 Dec.
      { id: "l2", bookId: "b3", memberId: "u2", issueDate: "2026-11-14", dueDate: "2026-11-28", returnDate: null },
    ],
    reservations: [],
    fines: [],
    notifications: [],
    validIds: [
      { universityId: "1001", studentName: "Member 1", registered: true },
      { universityId: "2001", studentName: "New Student", registered: false },
    ],
  };
}

function ok(result: Result): LibraryData {
  if (!result.ok) throw new Error(result.reason);
  return result.data;
}
const reason = (result: Result) => (result.ok ? null : result.reason);

describe("daily fines job", () => {
  it("charges overdue days x the fine rate of the member's type", () => {
    const fine = runDailyJob(fixture(), TODAY).fines[0];
    expect(fine).toMatchObject({ loanId: "l2", overdueDays: 4, amount: 8, status: "Unpaid" });
  });

  it("does not charge twice when it runs again on the same day", () => {
    const once = runDailyJob(fixture(), TODAY);
    expect(runDailyJob(once, TODAY).fines).toEqual(once.fines);
  });

  it("catches up on missed days", () => {
    const later = runDailyJob(runDailyJob(fixture(), TODAY), "2026-12-05");
    expect(later.fines).toHaveLength(1);
    expect(later.fines[0]).toMatchObject({ overdueDays: 7, amount: 14 });
  });

  it("stops growing once the book is returned", () => {
    const returned = ok(returnBook(fixture(), "b3", TODAY));
    expect(runDailyJob(returned, "2026-12-20").fines[0]).toMatchObject({ overdueDays: 4, amount: 8 });
  });
});

describe("issuing a book", () => {
  it("sets the due date to the issue date plus the loan period", () => {
    const data = ok(issueBook(fixture(), "b1", "u3", TODAY));
    expect(data.loans.at(-1)).toMatchObject({ bookId: "b1", memberId: "u3", dueDate: "2026-12-16" });
    expect(data.books.find((b) => b.id === "b1")?.status).toBe("Borrowed");
  });

  it("refuses a book that is already borrowed", () => {
    expect(reason(issueBook(fixture(), "b2", "u3", TODAY))).toMatch(/already borrowed/);
  });

  it("refuses a member who reached the borrowing limit", () => {
    const one = ok(issueBook(fixture(), "b1", "u1", TODAY));
    expect(reason(issueBook(one, "b4", "u1", TODAY))).toMatch(/borrowing limit/);
  });

  it("refuses a member with an unpaid fine", () => {
    expect(reason(issueBook(fixture(), "b1", "u2", TODAY))).toMatch(/unpaid fine/);
  });
});

describe("renewing a loan", () => {
  it("moves the due date forward by the loan period", () => {
    const data = ok(renewLoan(fixture(), "l1", "u1", TODAY));
    expect(data.loans.find((l) => l.id === "l1")?.dueDate).toBe("2026-12-24");
  });

  it("refuses when the loan is overdue", () => {
    expect(reason(renewLoan(fixture(), "l2", "u2", TODAY))).toMatch(/overdue/);
  });

  it("refuses when another member is waiting for the book", () => {
    const reserved = ok(reserveBook(fixture(), "u3", "b2", "2026-12-01T09:00:00.000Z"));
    expect(reason(renewLoan(reserved, "l1", "u1", TODAY))).toMatch(/waiting/);
  });
});

describe("reservations", () => {
  it("refuses an available book, a book the member has, and a second reservation", () => {
    const data = fixture();
    expect(reason(reserveBook(data, "u3", "b1", "2026-12-01T09:00:00.000Z"))).toMatch(/available/);
    expect(reason(reserveBook(data, "u1", "b2", "2026-12-01T09:00:00.000Z"))).toMatch(/borrowed/);
    const reserved = ok(reserveBook(data, "u3", "b2", "2026-12-01T09:00:00.000Z"));
    expect(reason(reserveBook(reserved, "u3", "b2", "2026-12-01T10:00:00.000Z"))).toMatch(/already reserved/);
  });

  it("holds a returned book for the first member in the waiting list and notifies them", () => {
    let data = ok(reserveBook(fixture(), "u3", "b2", "2026-12-01T09:00:00.000Z"));
    data = ok(reserveBook(data, "u2", "b2", "2026-12-01T09:00:01.000Z"));
    data = ok(returnBook(data, "b2", TODAY));

    expect(data.books.find((b) => b.id === "b2")?.status).toBe("Ready");
    expect(data.reservations.map((r) => [r.memberId, r.status])).toEqual([
      ["u3", "Ready"],
      ["u2", "Waiting"],
    ]);
    expect(data.notifications).toHaveLength(1);
    expect(data.notifications[0]).toMatchObject({ memberId: "u3", read: false });
  });

  it("issues a held book only to the member it is held for, then closes the reservation", () => {
    let data = ok(reserveBook(fixture(), "u3", "b2", "2026-12-01T09:00:00.000Z"));
    data = ok(returnBook(data, "b2", TODAY));

    expect(reason(issueBook(data, "b2", "u1", TODAY))).toMatch(/held for another member/);
    data = ok(issueBook(data, "b2", "u3", TODAY));
    expect(data.reservations[0]?.status).toBe("Completed");
  });
});

describe("membership and administration", () => {
  it("registers only university IDs that are valid and not used yet", () => {
    const input = { name: "New Student", password: "secret1" };
    expect(reason(registerMember(fixture(), { ...input, universityId: "9999" }, TODAY))).toMatch(/not in the library's list/);
    expect(reason(registerMember(fixture(), { ...input, universityId: "1001" }, TODAY))).toMatch(/already registered/);

    const data = ok(registerMember(fixture(), { ...input, universityId: "2001" }, TODAY));
    expect(data.users.at(-1)).toMatchObject({ universityId: "2001", role: "member", membershipTypeId: "t1" });
    expect(data.validIds.find((v) => v.universityId === "2001")?.registered).toBe(true);
  });

  it("refuses to remove a book that is borrowed or reserved", () => {
    expect(reason(removeBook(fixture(), "b2"))).toMatch(/borrowed/);
    let data = ok(reserveBook(fixture(), "u3", "b2", "2026-12-01T09:00:00.000Z"));
    data = ok(returnBook(data, "b2", TODAY));
    expect(reason(removeBook(data, "b2"))).toMatch(/reserved/);
    expect(ok(removeBook(fixture(), "b1")).books).toHaveLength(3);
  });

  it("refuses to remove a valid ID that is already registered", () => {
    expect(reason(removeValidId(fixture(), "1001"))).toMatch(/already registered/);
    expect(ok(removeValidId(fixture(), "2001")).validIds).toHaveLength(1);
  });
});
