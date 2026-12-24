import { Link, usePage } from "@inertiajs/react";
import { BookOpen, CirclePlus, House, ScanLine, Settings } from "lucide-react";
import { getSelectedDate, localToday } from "@/lib/selected-date";

const items = [
    { title: "Home", href: "/dashboard", match: "/dashboard", icon: House },
    { title: "Diary", href: "/diary", match: "/diary", icon: BookOpen },
    { title: "Scan", href: "/scanner", match: "/scanner", icon: ScanLine },
    { title: "Add", href: "/foods", match: "/foods", icon: CirclePlus },
    {
        title: "Settings",
        href: "/settings/body",
        match: "/settings",
        icon: Settings,
    },
];

export function MobileNav() {
    const { url } = usePage();
    // Built on each render, so the dates are still right after midnight
    const links: Record<string, () => string> = {
        Home: () => `/dashboard?date=${localToday()}`,
        Diary: () => `/diary?date=${localToday()}`,
        Add: () => `/foods?date=${getSelectedDate()}`,
    };

    return (
        <nav className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-40 grid grid-cols-5 items-center rounded-[28px] bg-white p-2 shadow-[0_8px_30px_rgba(60,40,90,0.18)] md:hidden dark:bg-[#262047]">
            {items.map((item) => {
                const active = url.startsWith(item.match);
                const scan = item.title === "Scan";
                // Home does a full page load, so it cannot get stuck on another screen
                const Tag = (item.title === "Home" ? "a" : Link) as typeof Link;

                return (
                    <Tag
                        key={item.title}
                        href={links[item.title]?.() ?? item.href}
                        aria-label={item.title}
                        aria-current={active ? "page" : undefined}
                        className={
                            scan
                                ? "mx-auto -mt-7 grid size-14 place-items-center rounded-full border-4 border-white bg-[#ff9f4d] text-white shadow-lg dark:border-[#262047]"
                                : `flex flex-col items-center gap-1 rounded-2xl py-2 text-[10px] font-semibold ${active ? "bg-[#fde6ef] text-[#ee5b8c] dark:bg-[#3a2d62]" : "text-[#7d7994] dark:text-[#a9a3c4]"}`
                        }
                    >
                        <item.icon className={scan ? "size-6" : "size-5"} />
                        {!scan && item.title}
                    </Tag>
                );
            })}
        </nav>
    );
}
