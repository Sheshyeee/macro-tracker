import { Head, Link, router, usePage } from "@inertiajs/react";
import { Camera, ChevronRight, Moon, Plus, Sun, Upload } from "lucide-react";
import { useEffect } from "react";
import { useAppearance } from "@/hooks/use-appearance";
import { dashboard, diary, scanner } from "@/routes";

type Item = {
    name: string;
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
};
type Meal = {
    id: number;
    type: string;
    eaten_at: string;
    items: Item[];
    thumbnail: string | null;
};
type Key = "protein" | "carbs" | "fat";
type Props = {
    date: string | null;
    meals: Meal[];
    weekTotals: Record<string, number>;
    target: number | null;
    macros: Partial<Record<Key, number>>;
};

const card =
    "rounded-2xl border border-[#eadfbd] bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900";
const muted = "text-xs text-[#75618a] dark:text-neutral-400";
const track = "bg-[#f5ecd3] dark:bg-neutral-800";
const colors: Record<Key, string> = {
    protein: "#8e2f7a",
    carbs: "#c59a1f",
    fat: "#6b3fa0",
};

const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const add = (d: Date, n: number) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sum = (items: Item[], key: "kcal" | Key) =>
    Math.round(items.reduce((t, i) => t + Number(i[key]), 0));
const weekday = (d: Date) =>
    d.toLocaleDateString("en-US", { weekday: "short" });

export default function Dashboard({
    date,
    meals,
    weekTotals,
    target,
    macros,
}: Props) {
    const { user } = usePage().props.auth;
    const { updateAppearance } = useAppearance();
    const toggleTheme = () =>
        updateAppearance(
            document.documentElement.classList.contains("dark")
                ? "light"
                : "dark",
        );

    // Use the device's date, not the server's timezone
    useEffect(() => {
        if (!date)
            router.get(
                "/dashboard",
                { date: iso(new Date()) },
                { replace: true },
            );
    }, [date]);

    if (!date) return null;

    const day = new Date(`${date}T00:00:00`);
    const week = Array.from({ length: 7 }, (_, i) =>
        add(day, i - day.getDay()),
    );
    const all = meals.flatMap((m) => m.items);
    const eaten = sum(all, "kcal");
    const logged = Object.values(weekTotals);
    const average = logged.length
        ? Math.round(logged.reduce((a, b) => a + b, 0) / logged.length)
        : 0;
    const scale = Math.max(target ?? 0, ...logged, 1) * 1.15;
    const hour = new Date().getHours();
    const greeting =
        hour < 12
            ? "Good morning"
            : hour < 18
              ? "Good afternoon"
              : "Good evening";

    return (
        <>
            <Head title="Dashboard" />
            <div className="min-h-full bg-[#faf6ea] p-4 text-[#2a0044] dark:bg-neutral-950 dark:text-neutral-100">
                <div className="mx-auto max-w-5xl space-y-4">
                    <header className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            {user.avatar && (
                                <img
                                    src={user.avatar}
                                    alt=""
                                    referrerPolicy="no-referrer"
                                    className="size-11 rounded-full"
                                />
                            )}
                            <div>
                                <p className={muted}>
                                    {day.toLocaleDateString("en-US", {
                                        weekday: "long",
                                        month: "short",
                                        day: "numeric",
                                    })}
                                </p>
                                <h1 className="text-lg font-bold">
                                    {greeting}, {user.name.split(" ")[0]}
                                </h1>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={toggleTheme}
                            aria-label="Toggle light and dark mode"
                            className="grid size-10 place-items-center rounded-full bg-[#f5ecd3] text-[#8e2f7a] dark:bg-neutral-800 dark:text-neutral-100"
                        >
                            <Moon className="size-5 dark:hidden" />
                            <Sun className="hidden size-5 dark:block" />
                        </button>
                    </header>

                    <div className={`${card} grid grid-cols-7 gap-1 !p-2`}>
                        {week.map((d) => (
                            <Link
                                key={iso(d)}
                                href={`/dashboard?date=${iso(d)}`}
                                preserveScroll
                                className={`rounded-xl py-2 text-center text-xs ${iso(d) === date ? "bg-[#8e2f7a] text-white" : ""}`}
                            >
                                {weekday(d)}
                                <span className="block font-bold">
                                    {d.getDate()}
                                </span>
                                <span
                                    className={`mx-auto mt-1 block size-1 rounded-full ${weekTotals[iso(d)] ? "bg-current" : ""}`}
                                />
                            </Link>
                        ))}
                    </div>

                    <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
                        <div className="space-y-4">
                            <section className={`${card} space-y-4`}>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className={muted}>Daily calories</p>
                                        <h2 className="font-bold">
                                            Energy balance
                                        </h2>
                                    </div>
                                    {target && (
                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-semibold ${track}`}
                                        >
                                            {eaten > target
                                                ? "Over target"
                                                : "Within target"}
                                        </span>
                                    )}
                                </div>
                                <div
                                    className="mx-auto grid size-48 place-items-center rounded-full"
                                    style={{
                                        background: `conic-gradient(#8e2f7a ${target ? Math.min(100, (eaten / target) * 100) : 0}%, rgba(142,47,122,0.15) 0)`,
                                    }}
                                >
                                    <div className="grid size-40 place-content-center rounded-full bg-white text-center dark:bg-neutral-900">
                                        <p className="text-3xl font-bold">
                                            {eaten.toLocaleString()}
                                        </p>
                                        <p className={muted}>kcal eaten</p>
                                    </div>
                                </div>
                                {target ? (
                                    <div className="flex justify-between border-t border-[#eadfbd] pt-3 text-sm dark:border-neutral-800">
                                        <p>
                                            <span className={`block ${muted}`}>
                                                Daily target
                                            </span>
                                            <b>
                                                {target.toLocaleString()} kcal
                                            </b>
                                        </p>
                                        <p className="text-right">
                                            <span className={`block ${muted}`}>
                                                {eaten > target
                                                    ? "Over by"
                                                    : "Remaining"}
                                            </span>
                                            <b>
                                                {Math.abs(
                                                    target - eaten,
                                                ).toLocaleString()}{" "}
                                                kcal
                                            </b>
                                        </p>
                                    </div>
                                ) : (
                                    <Link
                                        href="/settings/body"
                                        className="block rounded-xl bg-[#8e2f7a] py-3 text-center text-sm font-semibold text-white"
                                    >
                                        Set up calorie target
                                    </Link>
                                )}
                            </section>

                            <div className="grid grid-cols-3 gap-3">
                                {(["protein", "carbs", "fat"] as const).map(
                                    (k) => {
                                        const goal = macros[k];
                                        const percent = goal
                                            ? Math.round(
                                                  (sum(all, k) / goal) * 100,
                                              )
                                            : 0;
                                        return (
                                            <div
                                                key={k}
                                                className={`${card} !p-3`}
                                            >
                                                <p className="flex justify-between text-xs capitalize">
                                                    <span>{k}</span>
                                                    {goal ? (
                                                        <span>{percent}%</span>
                                                    ) : null}
                                                </p>
                                                <p className="my-1 text-xl font-bold">
                                                    {sum(all, k)}
                                                    <span className={muted}>
                                                        {goal
                                                            ? ` / ${goal}g`
                                                            : "g"}
                                                    </span>
                                                </p>
                                                <div
                                                    className={`h-1.5 rounded-full ${track}`}
                                                >
                                                    <div
                                                        className="h-full rounded-full"
                                                        style={{
                                                            width: `${Math.min(100, percent)}%`,
                                                            background:
                                                                colors[k],
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    },
                                )}
                            </div>

                            <section className={card}>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h2 className="font-bold">
                                            Weekly overview
                                        </h2>
                                        <p className={muted}>
                                            {target
                                                ? `Daily intake vs ${target.toLocaleString()} kcal goal`
                                                : "Daily intake"}
                                        </p>
                                    </div>
                                    <span
                                        className={`rounded-full px-3 py-1 text-xs font-semibold ${track}`}
                                    >
                                        Avg {average.toLocaleString()} kcal
                                    </span>
                                </div>
                                <div className="relative mt-4 flex h-36 gap-2">
                                    {target && (
                                        <div
                                            className="absolute inset-x-0 z-10 border-t border-dashed border-[#75618a]"
                                            style={{
                                                bottom: `${(target / scale) * 100}%`,
                                            }}
                                        />
                                    )}
                                    {week.map((d) => (
                                        <div
                                            key={iso(d)}
                                            title={`${weekTotals[iso(d)] ?? 0} kcal`}
                                            className={`flex flex-1 items-end rounded-t-lg ${track}`}
                                        >
                                            <div
                                                className={`w-full rounded-t-lg ${iso(d) === date ? "bg-[#8e2f7a]" : "bg-[#520066] dark:bg-[#a4509a]"}`}
                                                style={{
                                                    height: `${((weekTotals[iso(d)] ?? 0) / scale) * 100}%`,
                                                }}
                                            />
                                        </div>
                                    ))}
                                </div>
                                <div className="mt-1 flex gap-2">
                                    {week.map((d) => (
                                        <span
                                            key={iso(d)}
                                            className={`flex-1 text-center ${muted}`}
                                        >
                                            {weekday(d)}
                                        </span>
                                    ))}
                                </div>
                            </section>
                        </div>

                        <div className="space-y-4">
                            <section
                                className={`${card} space-y-3 !bg-[#f3e3e0] dark:!bg-[#2a1428]`}
                            >
                                <h2 className="text-lg font-bold">
                                    What’s on your plate?
                                </h2>
                                <p className={muted}>
                                    Take a photo and estimate its calories,
                                    protein, carbs and fat.
                                </p>
                                <div className="flex gap-2">
                                    <Link
                                        href={scanner()}
                                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#8e2f7a] py-3 text-sm font-semibold text-white"
                                    >
                                        <Camera className="size-4" /> Scan food
                                    </Link>
                                    <Link
                                        href={scanner()}
                                        className="flex items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold dark:bg-neutral-800"
                                    >
                                        <Upload className="size-4" /> Upload
                                    </Link>
                                </div>
                            </section>

                            <section className={card}>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h2 className="font-bold">
                                            {date === iso(new Date())
                                                ? "Today’s meals"
                                                : "Meals"}
                                        </h2>
                                        <p className={muted}>
                                            Logged: {all.length}{" "}
                                            {all.length === 1
                                                ? "item"
                                                : "items"}
                                        </p>
                                    </div>
                                    <Link
                                        href={`/diary?date=${date}`}
                                        className="text-xs font-semibold"
                                    >
                                        View diary
                                    </Link>
                                </div>
                                {meals.map((m) => (
                                    <Link
                                        key={m.id}
                                        href={`/diary?date=${date}`}
                                        className="flex items-center gap-3 border-b border-[#eadfbd] py-3 dark:border-neutral-800"
                                    >
                                        {m.thumbnail ? (
                                            <img
                                                src={m.thumbnail}
                                                alt=""
                                                className="size-11 rounded-xl object-cover"
                                            />
                                        ) : (
                                            <span
                                                className={`size-11 rounded-xl ${track}`}
                                            />
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <p className={`uppercase ${muted}`}>
                                                {m.type},{" "}
                                                {new Date(
                                                    m.eaten_at,
                                                ).toLocaleTimeString([], {
                                                    hour: "numeric",
                                                    minute: "2-digit",
                                                })}
                                            </p>
                                            <p className="truncate text-sm font-semibold">
                                                {m.items
                                                    .map((i) => i.name)
                                                    .join(", ")}
                                            </p>
                                            <p className={muted}>
                                                {sum(m.items, "kcal")} kcal, P{" "}
                                                {sum(m.items, "protein")}g, C{" "}
                                                {sum(m.items, "carbs")}g, F{" "}
                                                {sum(m.items, "fat")}g
                                            </p>
                                        </div>
                                        <ChevronRight className="size-4" />
                                    </Link>
                                ))}
                                {!meals.length && (
                                    <p className={`py-4 text-center ${muted}`}>
                                        No meals logged yet.
                                    </p>
                                )}
                                <Link
                                    href={`/scanner?date=${date}`}
                                    className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#eadfbd] py-2 text-xs font-semibold dark:border-neutral-700"
                                >
                                    <Plus className="size-4" /> Log another food
                                </Link>
                            </section>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: dashboard() }],
};
