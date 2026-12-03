import { prisma } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Users } from "lucide-react";
import { Prisma } from "@prisma/client";
import { PageNumbersLink as PageNumbers, PaginationLink } from "@/components/portal/PageNumbers";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search } from "lucide-react";

const PAGE_SIZE = 50;

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const search = typeof params.q === "string" ? params.q.trim() : "";
  const page = Math.max(1, parseInt(typeof params.page === "string" ? params.page : "1", 10) || 1);

  const where: Prisma.CustomerWhereInput = { active: true };
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { phone: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
      { city: { contains: search, mode: "insensitive" } },
    ];
  }

  const [totalCount, customers] = await Promise.all([
    prisma.customer.count({ where }),
    prisma.customer.findMany({
      where,
      orderBy: { name: "asc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const startItem = totalCount === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(page * PAGE_SIZE, totalCount);

  function pageUrl(pageNum: number): string {
    const p = new URLSearchParams();
    if (search) p.set("q", search);
    if (pageNum > 1) p.set("page", String(pageNum));
    const qs = p.toString();
    return `/portal/customers${qs ? `?${qs}` : ""}`;
  }

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Customers
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {totalCount.toLocaleString()} active {totalCount === 1 ? "customer" : "customers"}
          </p>
        </div>
      </div>

      <form method="get" className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          name="q"
          defaultValue={search}
          placeholder="Search by name, phone, email, or city..."
          className="w-full h-10 pl-9 pr-3 rounded-lg border border-input bg-card text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 outline-none transition-colors"
        />
      </form>

      {customers.length === 0 ? (
        <Card className="p-12 text-center">
          <Users className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">
            {search ? "No customers match your search." : "No customers yet. They'll appear here as work orders are created."}
          </p>
        </Card>
      ) : (
        <>
          <Card className="p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-secondary/50 text-left">
                    <th className="px-4 py-2.5 font-medium text-muted-foreground">Name</th>
                    <th className="px-4 py-2.5 font-medium text-muted-foreground hidden sm:table-cell">Phone</th>
                    <th className="px-4 py-2.5 font-medium text-muted-foreground hidden md:table-cell">Email</th>
                    <th className="px-4 py-2.5 font-medium text-muted-foreground hidden lg:table-cell">City</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {customers.map((c) => (
                    <tr key={c.id} className="hover:bg-secondary/30 transition-colors">
                      <td className="px-4 py-2.5 font-medium text-foreground">{c.name}</td>
                      <td className="px-4 py-2.5 hidden sm:table-cell text-muted-foreground">{c.phone || "—"}</td>
                      <td className="px-4 py-2.5 hidden md:table-cell text-muted-foreground">{c.email || "—"}</td>
                      <td className="px-4 py-2.5 hidden lg:table-cell text-muted-foreground">
                        {c.city ? `${c.city}, ${c.state}` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="flex items-center justify-between gap-4 text-sm">
            <p className="text-muted-foreground whitespace-nowrap">
              {startItem}–{endItem} of {totalCount.toLocaleString()}
            </p>
            <div className="flex items-center gap-1">
              <PaginationLink href={pageUrl(1)} disabled={page <= 1} label="First page">
                <ChevronsLeft className="w-4 h-4" />
              </PaginationLink>
              <PaginationLink href={pageUrl(page - 1)} disabled={page <= 1} label="Previous page">
                <ChevronLeft className="w-4 h-4" />
              </PaginationLink>
              <PageNumbers currentPage={page} totalPages={totalPages} pageUrl={pageUrl} />
              <PaginationLink href={pageUrl(page + 1)} disabled={page >= totalPages} label="Next page">
                <ChevronRight className="w-4 h-4" />
              </PaginationLink>
              <PaginationLink href={pageUrl(totalPages)} disabled={page >= totalPages} label="Last page">
                <ChevronsRight className="w-4 h-4" />
              </PaginationLink>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
