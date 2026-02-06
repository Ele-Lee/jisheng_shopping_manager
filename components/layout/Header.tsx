"use client";

import Link from "next/link";
import { FileSpreadsheet, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HeaderProps {
  onMenuClick?: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-14 items-center px-4">
        {/* Mobile menu button */}
        <Button
          variant="ghost"
          size="icon"
          className="mr-2 md:hidden"
          onClick={onMenuClick}
        >
          <Menu className="h-5 w-5" />
          <span className="sr-only">Toggle menu</span>
        </Button>

        {/* Logo */}
        <Link href="/" className="flex items-center space-x-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <FileSpreadsheet className="h-5 w-5 text-white" />
          </div>
          <span className="hidden font-bold sm:inline-block">
            Excel 解析落库
          </span>
        </Link>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Right side actions */}
        <nav className="flex items-center space-x-2">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/import">开始导入</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
