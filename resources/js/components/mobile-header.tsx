import { Link, usePage } from "@inertiajs/react";
import { Menu, Moon, Sun } from "lucide-react";
import type { ReactNode } from "react";
import { useSidebar } from "@/components/ui/sidebar";
import { useAppearance } from "@/hooks/use-appearance";
import { dashboard } from "@/routes";

const button =
    "grid size-9 shrink-0 place-items-center rounded-full bg-[#f5f3f7] text-[#1f1a3d] dark:bg-[#322a5a] dark:text-[#f6f4ff]";

// Home and Diary need the device's date. Without it they load twice, with a blank screen in between
const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

// Top bar for phones, where the sidebar (and its logo) is hidden
export function MobileHeader({ children }: { children?: ReactNode }) {
    const { user } = usePage().props.auth;
    const { toggleSidebar } = useSidebar();
    const { updateAppearance } = useAppearance();

    return (
        // The outer box keeps the bar's space in the page, because the bar is fixed
        <div className="h-13 w-full shrink-0 md:hidden">
            <div className="fixed inset-x-0 top-0 z-30 bg-[#f5f3f7]/90 px-4 pt-4 pb-2 backdrop-blur dark:bg-[#1c1736]/90">
                <div className="flex w-full items-center gap-1.5 rounded-full bg-white p-2 text-[#1f1a3d] shadow-[0_8px_24px_rgba(60,40,90,0.07)] dark:bg-[#262047] dark:text-[#f6f4ff] dark:shadow-none">
                    <Link
                        href={`${dashboard().url}?date=${today()}`}
                        className="mr-auto flex min-w-0 items-center gap-2.5"
                    >
                        <img
                            src="/logo.png"
                            alt=""
                            className="size-9 shrink-0 object-contain"
                        />
                        <span className="min-w-0 leading-tight">
                            <span className="block text-[9px] font-extrabold tracking-[0.2em] text-[#ee5b8c]">
                                NOURISH
                            </span>
                            <span className="block truncate text-sm font-extrabold">
                                Calorie Tracker
                            </span>
                        </span>
                    </Link>

                    {children}

                    <button
                        type="button"
                        aria-label="Toggle light and dark mode"
                        onClick={() =>
                            updateAppearance(
                                document.documentElement.classList.contains("dark")
                                    ? "light"
                                    : "dark",
                            )
                        }
                        className={button}
                    >
                        <Moon className="size-4 dark:hidden" />
                        <Sun className="hidden size-4 dark:block" />
                    </button>

                    <button
                        type="button"
                        onClick={toggleSidebar}
                        aria-label="Open menu"
                        className="relative size-9 shrink-0 rounded-full bg-[#fde6ef] text-sm font-bold text-[#ee5b8c]"
                    >
                        {user.avatar ? (
                            <img
                                src={user.avatar}
                                alt=""
                                referrerPolicy="no-referrer"
                                className="size-full rounded-full object-cover"
                            />
                        ) : (
                            user.name.charAt(0)
                        )}
                        <span className="absolute -right-0.5 -bottom-0.5 grid size-4 place-items-center rounded-full border-2 border-white bg-[#ee5b8c] text-white dark:border-[#262047]">
                            <Menu className="size-2" />
                        </span>
                    </button>
                </div>
            </div>
        </div>
    );
}