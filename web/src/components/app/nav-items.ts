import type { LucideIcon } from "lucide-react";
import {
  Bell,
  BookOpen,
  ExternalLink,
  FilePlus2,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  Library,
  ScrollText,
  ShieldCheck,
  Table2,
  Trash2,
  UserCog,
  Users,
} from "lucide-react";

import type { AppRole } from "@/modules/auth/roles";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: readonly AppRole[];
  section: "workspace" | "administration";
  requiresStudentSubmission?: boolean;
};

export const navItems: readonly NavItem[] = [
  {
    label: "My progress",
    href: "/my/progress",
    icon: GraduationCap,
    roles: ["student"],
    section: "workspace",
  },
  {
    label: "Submit my result",
    href: "/my/results/new",
    icon: FilePlus2,
    roles: ["student"],
    section: "workspace",
    requiresStudentSubmission: true,
  },
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["admin", "staff"],
    section: "workspace",
  },
  {
    label: "Students",
    href: "/students",
    icon: Users,
    roles: ["admin", "staff"],
    section: "workspace",
  },
  {
    label: "Submit result",
    href: "/results/new",
    icon: FilePlus2,
    roles: ["admin", "staff"],
    section: "workspace",
  },
  {
    label: "Verification",
    href: "/verification",
    icon: ShieldCheck,
    roles: ["admin", "staff"],
    section: "workspace",
  },
  {
    label: "Records",
    href: "/records",
    icon: Table2,
    roles: ["admin", "staff"],
    section: "workspace",
  },
  {
    label: "Reports",
    href: "/reports",
    icon: FileSpreadsheet,
    roles: ["admin", "staff"],
    section: "workspace",
  },
  {
    label: "Catalogue",
    href: "/catalogue",
    icon: BookOpen,
    roles: ["admin", "staff", "student"],
    section: "workspace",
  },
  {
    label: "Exam links",
    href: "/links",
    icon: ExternalLink,
    roles: ["admin", "staff", "student"],
    section: "workspace",
  },
  {
    label: "Notifications",
    href: "/notifications",
    icon: Bell,
    roles: ["admin", "staff", "student"],
    section: "workspace",
  },
  {
    label: "Courses",
    href: "/settings/courses",
    icon: Library,
    roles: ["admin"],
    section: "administration",
  },
  {
    label: "Accounts",
    href: "/settings/accounts",
    icon: UserCog,
    roles: ["admin"],
    section: "administration",
  },
  {
    label: "Deleted submissions",
    href: "/deleted-submissions",
    icon: Trash2,
    roles: ["admin"],
    section: "administration",
  },
  {
    label: "Audit log",
    href: "/audit",
    icon: ScrollText,
    roles: ["admin"],
    section: "administration",
  },
];

export function navigationFor(role: AppRole, options?: { studentSubmission?: boolean }): NavItem[] {
  return navItems.filter((item) => {
    if (!item.roles.includes(role)) return false;
    if (item.requiresStudentSubmission) return options?.studentSubmission === true;
    return true;
  });
}
