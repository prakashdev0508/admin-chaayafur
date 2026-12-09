import { type ColumnDef } from "@tanstack/react-table";
import { Eye } from "lucide-react";
import { Link } from "react-router-dom";
import { buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate, formatPhone } from "@/lib/format";
import {
  franchiseInvestmentLabels,
  franchiseStatusLabels,
  franchiseStatusVariants,
  franchiseTimelineLabels,
} from "@/lib/franchise-status";
import { cn } from "@/lib/utils";
import type { FranchiseEnquiry } from "@/types/franchise";

function stopRowClick(event: React.MouseEvent) {
  event.stopPropagation();
}

export const franchiseColumns: ColumnDef<FranchiseEnquiry>[] = [
  {
    accessorKey: "fullName",
    header: "Name",
    cell: ({ row }) => (
      <Link
        to={`/franchise/${row.original.id}`}
        onClick={stopRowClick}
        className="font-medium hover:underline"
      >
        {row.original.fullName}
      </Link>
    ),
  },
  {
    accessorKey: "city",
    header: "City",
    cell: ({ row }) => (
      <span className="text-muted-foreground">{row.original.city}</span>
    ),
  },
  {
    accessorKey: "pinCode",
    header: "PIN",
    cell: ({ row }) => (
      <span className="tabular-nums">{row.original.pinCode}</span>
    ),
  },
  {
    id: "mobile",
    header: "Mobile",
    cell: ({ row }) => formatPhone(row.original.mobileNumber),
  },
  {
    id: "investment",
    header: "Investment",
    cell: ({ row }) =>
      franchiseInvestmentLabels[row.original.investmentCapacity],
  },
  {
    id: "timeline",
    header: "Timeline",
    cell: ({ row }) => franchiseTimelineLabels[row.original.startTimeline],
  },
  {
    id: "status",
    header: "Status",
    cell: ({ row }) => (
      <StatusBadge variant={franchiseStatusVariants[row.original.status]}>
        {franchiseStatusLabels[row.original.status]}
      </StatusBadge>
    ),
  },
  {
    accessorKey: "createdAt",
    header: "Received",
    cell: ({ row }) => formatDate(row.original.createdAt),
  },
  {
    id: "actions",
    header: "",
    cell: ({ row }) => (
      <Link
        to={`/franchise/${row.original.id}`}
        onClick={stopRowClick}
        className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }))}
        aria-label={`View enquiry from ${row.original.fullName}`}
      >
        <Eye className="size-4" />
      </Link>
    ),
  },
];
