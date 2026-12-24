import { AppContent } from "@/components/app-content";
import { AppShell } from "@/components/app-shell";
import { AppSidebar } from "@/components/app-sidebar";
import { MobileNav } from "@/components/mobile-nav";
import type { AppLayoutProps } from "@/types";

export default function AppSidebarLayout({ children }: AppLayoutProps) {
    return (
        <AppShell variant="sidebar">
            <AppSidebar />
            <AppContent
                variant="sidebar"
                className="min-w-0 overflow-x-clip bg-[#f5f3f7] pb-28 md:pb-0 dark:bg-[#1c1736]"
            >
                {children}
            </AppContent>
            <MobileNav />
        </AppShell>
    );
}
