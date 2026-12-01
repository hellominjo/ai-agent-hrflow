
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  House,
  Wallet,
  ClipboardList,
} from "lucide-react";

const menus = [
  {
    label: "홈",
    path: "/home",
    icon: House,
  },
  {
    label: "급여 설명",
    path: "/payroll",
    icon: Wallet,
  },
  {
    label: "내 Case",
    path: "/cases",
    icon: ClipboardList,
  },
];

export default function BottomNav() {

  const pathname = usePathname();

  return (
    <nav className="hr-bottom-nav">

      {menus.map((menu) => {

        const Icon = menu.icon;

        const active =
          pathname === menu.path ||
          pathname.startsWith(menu.path + "/");

        return (
          <Link
            key={menu.path}
            href={menu.path}
            className={active ? "active" : ""}
            aria-current={
              active ? "page" : undefined
            }
          >
            <Icon size={21} />
            <span>{menu.label}</span>
          </Link>
        );
      })}

    </nav>
  );
}
