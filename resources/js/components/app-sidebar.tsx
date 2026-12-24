import { Link, router, usePage } from "@inertiajs/react";
import {
    House,
    BookOpen,
    ScanLine,
    Settings,
    LogOut,
    ChevronRight,
    CirclePlus,
    Moon,
    Sun,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarTrigger,
    useSidebar,
} from "@/components/ui/sidebar";
import { useAppearance } from "@/hooks/use-appearance";
import { useInitials } from "@/hooks/use-initials";
import { dashboard, diary, logout, scanner } from "@/routes";

// Home and Diary need the device's date. Without it they load twice, with a blank screen in between
const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

const navItems = [
    { title: "Home", href: dashboard(), match: dashboard().url, icon: House },
    { title: "Diary", href: diary(), match: diary().url, icon: BookOpen },
    { title: "Scanner", href: scanner(), match: scanner().url, icon: ScanLine },
    { title: "Add Food", href: "/foods", match: "/foods", icon: CirclePlus },
    {
        title: "Settings",
        href: "/settings/body",
        match: "/settings",
        icon: Settings,
    },
];

export function AppSidebar() {
    const { url, props } = usePage<{
        auth: {
            user: {
                name: string;
                email: string;
                avatar?: string;
                daily_kcal_target?: number | null;
            };
        };
    }>();
    const user = props.auth.user;
    const getInitials = useInitials();
    const { setOpenMobile } = useSidebar();
    const { updateAppearance } = useAppearance();
    const path = url.split("?")[0];
    const home = `${dashboard().url}?date=${today()}`;
    // Built on each render, so the date is still right after midnight
    const links: Record<string, string> = {
        Home: home,
        Diary: `${diary().url}?date=${today()}`,
    };

    return (
        <Sidebar
            collapsible="icon"
            variant="sidebar"
            className="group-data-[side=left]:border-r-0"
        >
            <SidebarHeader className="relative items-center gap-3 pt-4 group-data-[collapsible=icon]:pt-2">
                <SidebarTrigger className="absolute top-2.5 right-2 text-[#7d7994] group-data-[collapsible=icon]:static dark:text-[#a9a3c4]" />

                <p className="text-sm font-extrabold tracking-[0.2em] text-[#ee5b8c] uppercase group-data-[collapsible=icon]:hidden">
                    Nourish
                </p>

                <Link
                    href={home}
                    prefetch
                    className="flex flex-col items-center gap-2 rounded-xl focus-visible:ring-2 focus-visible:ring-[#ee5b8c] focus-visible:outline-none"
                >
                    <span className="flex size-20 items-center justify-center rounded-full bg-white p-1.5 shadow-[0_8px_24px_rgba(60,40,90,0.10)] group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:p-0.5 dark:bg-white/10 dark:shadow-none">
                        <img
                            src="/logo.png"
                            alt=""
                            className="size-full object-contain"
                        />
                    </span>
                    <span className="text-base font-bold text-[#1f1a3d] group-data-[collapsible=icon]:sr-only dark:text-white">
                        Calorie Tracker
                    </span>
                </Link>

                {user.daily_kcal_target && (
                    <p className="-mt-2.5 text-sm font-semibold text-[#d93f74] group-data-[collapsible=icon]:hidden dark:text-[#f27aaa]">
                        {Number(user.daily_kcal_target).toLocaleString("en-US")}{" "}
                        kcal goal
                    </p>
                )}
            </SidebarHeader>

            <SidebarContent className="px-3 pt-4 group-data-[collapsible=icon]:px-2">
                <nav className="rounded-3xl bg-white p-3 shadow-[0_10px_30px_rgba(60,40,90,0.07)] group-data-[collapsible=icon]:rounded-xl group-data-[collapsible=icon]:p-0 dark:bg-transparent dark:p-0 dark:shadow-none">
                    <SidebarMenu className="gap-1">
                        {navItems.map((item) => {
                            const active = path.startsWith(item.match);

                            return (
                                <SidebarMenuItem key={item.title}>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={active}
                                        tooltip={{ children: item.title }}
                                        className="h-11 gap-3 rounded-2xl pr-3 pl-6 font-semibold text-[#7d7994] hover:bg-[#fdf0f5] hover:text-[#ee5b8c] data-[active=true]:bg-[#fdf0f5] data-[active=true]:text-[#ee5b8c] dark:text-[#cbc6e0] dark:hover:bg-white/5 dark:data-[active=true]:bg-linear-to-r dark:data-[active=true]:from-[#7a3478] dark:data-[active=true]:to-[#4a2b66] dark:data-[active=true]:text-white [&>svg]:size-[18px]"
                                    >
                                        <Link
                                            href={
                                                links[item.title] ?? item.href
                                            }
                                            prefetch
                                            aria-current={
                                                active ? "page" : undefined
                                            }
                                            onClick={() => setOpenMobile(false)}
                                        >
                                            <item.icon />
                                            <span>{item.title}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            );
                        })}
                    </SidebarMenu>
                </nav>
            </SidebarContent>

            <SidebarFooter className="gap-3 px-3 pb-4 group-data-[collapsible=icon]:px-2">
                <div className="flex items-center justify-between pl-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:pl-0">
                    <p className="text-sm font-bold text-[#1f1a3d] group-data-[collapsible=icon]:hidden dark:text-white">
                        Account
                    </p>
                    <div className="flex gap-1 group-data-[collapsible=icon]:flex-col">
                        <button
                            type="button"
                            aria-label="Toggle light and dark mode"
                            title="Toggle light and dark mode"
                            onClick={() =>
                                updateAppearance(
                                    document.documentElement.classList.contains(
                                        "dark",
                                    )
                                        ? "light"
                                        : "dark",
                                )
                            }
                            className="grid size-8 place-items-center rounded-full text-[#7d7994] transition-colors hover:bg-[#fdf0f5] hover:text-[#ee5b8c] focus-visible:ring-2 focus-visible:ring-[#ee5b8c] focus-visible:outline-none dark:text-[#cbc6e0] dark:hover:bg-white/10"
                        >
                            <Moon className="size-4 dark:hidden" />
                            <Sun className="hidden size-4 dark:block" />
                        </button>
                        <Link
                            href={logout()}
                            as="button"
                            aria-label="Sign out"
                            title="Sign out"
                            onClick={() => router.flushAll()}
                            className="grid size-8 place-items-center rounded-full text-[#7d7994] transition-colors hover:bg-[#fdf0f5] hover:text-[#ee5b8c] focus-visible:ring-2 focus-visible:ring-[#ee5b8c] focus-visible:outline-none dark:text-[#cbc6e0] dark:hover:bg-white/10"
                        >
                            <LogOut className="size-4" />
                        </Link>
                    </div>
                </div>
                <Link
                    href="/settings/body"
                    prefetch
                    onClick={() => setOpenMobile(false)}
                    aria-label={`Body settings for ${user.name}`}
                    className="flex items-center gap-3 rounded-full bg-white p-2 pr-3 shadow-[0_8px_24px_rgba(60,40,90,0.08)] group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0 focus-visible:ring-2 focus-visible:ring-[#ee5b8c] focus-visible:outline-none dark:bg-[#2a2350] dark:shadow-none"
                >
                    <Avatar className="size-10 group-data-[collapsible=icon]:size-8">
                        <AvatarImage
                            src={user.avatar}
                            alt=""
                            className="object-cover"
                        />
                        <AvatarFallback className="bg-[#fdf0f5] text-xs font-bold text-[#ee5b8c]">
                            {getInitials(user.name)}
                        </AvatarFallback>
                    </Avatar>
                    <span className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                        <span className="block truncate text-sm font-bold text-[#1f1a3d] dark:text-white">
                            {user.name}
                        </span>
                        <span className="block truncate text-xs text-[#7d7994] dark:text-[#a9a3c4]">
                            {user.email}
                        </span>
                    </span>
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#ee5b8c] text-white group-data-[collapsible=icon]:hidden">
                        <ChevronRight className="size-3.5" />
                    </span>
                </Link>
            </SidebarFooter>
        </Sidebar>
    );
}
