import { Head, Link, router, usePage } from "@inertiajs/react";
import {
    ArrowRight,
    Apple,
    ChevronLeft,
    ChevronRight,
    Coffee,
    Flame,
    Moon,
    Plus,
    Sun,
    Beef,
    UtensilsCrossed,
    Soup,
    Camera,
} from "lucide-react";
import { useEffect } from "react";
import { useAppearance } from "@/hooks/use-appearance";
import { dashboard } from "@/routes";
import { MobileHeader } from "@/components/mobile-header";
import { getSelectedDate, setSelectedDate } from "@/lib/selected-date";

type Key = "protein" | "carbs" | "fat";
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
type Props = {
    date: string | null;
    meals: Meal[];
    weekTotals: Record<string, number>;
    previousTotals?: Record<string, number>;
    target: number | null;
    macros: Partial<Record<Key, number>>;
};

const card =
    "rounded-[28px] bg-white shadow-[0_10px_30px_rgba(60,40,90,0.06)] dark:bg-[#262047] dark:shadow-none";
const muted = "text-xs text-[#7d7994] dark:text-[#a9a3c4]";
const line = "border-[#ece9f1] dark:border-[#383060]";
const arrow =
    "grid size-8 shrink-0 place-items-center rounded-full hover:bg-[#f5f3f7] dark:hover:bg-[#322a5a]";

const slots = [
    { type: "Breakfast", icon: Coffee, tone: "bg-[#fde6ef] text-[#ee5b8c]" },
    {
        type: "Lunch",
        icon: UtensilsCrossed,
        tone: "bg-[#f3e4fb] text-[#a86fd1]",
    },
    { type: "Snacks", icon: Apple, tone: "bg-[#ffeadb] text-[#f47b36]" },
    { type: "Dinner", icon: Soup, tone: "bg-[#e6ebfd] text-[#6f7ff0]" },
];

const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const add = (d: Date, n: number) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sum = (items: Item[], key: "kcal" | Key) =>
    Math.round(items.reduce((t, i) => t + Number(i[key]), 0));
const short = (d: Date) =>
    d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

export default function Dashboard({
    date,
    meals,
    weekTotals,
    previousTotals = {},
    target,
    macros,
}: Props) {
    const { updateAppearance } = useAppearance();
    const { user } = usePage().props.auth;

    // Use the device's date, not the server's timezone
    useEffect(() => {
        if (!date)
            router.get(
                "/dashboard",
                { date: getSelectedDate() },
                { replace: true },
            );
    }, [date]);

    // Remember the chosen day for the scanner
    useEffect(() => {
        if (date) setSelectedDate(date);
    }, [date]);

    if (!date) return null;

    const go = (d: Date) =>
        router.get(
            "/dashboard",
            { date: iso(d) },
            { preserveScroll: true, preserveState: true },
        );
    const day = new Date(`${date}T00:00:00`);
    const week = Array.from({ length: 7 }, (_, i) =>
        add(day, i - day.getDay()),
    );
    const all = meals.flatMap((m) => m.items);
    const eaten = sum(all, "kcal");
    const loggedMeals = slots.filter((s) =>
        meals.some((m) => m.type === s.type && m.items.length),
    ).length;
    const percent = target ? Math.round((eaten / target) * 100) : 0;
    const totals = week.map((d) => weekTotals[iso(d)] ?? 0);
    const previous = week.map((d) => previousTotals[iso(add(d, -7))] ?? 0);
    const logged = totals.filter(Boolean);
    const average = logged.length
        ? Math.round(logged.reduce((a, b) => a + b, 0) / logged.length)
        : 0;
    const max =
        Math.ceil(
            (Math.max(target ?? 0, ...totals, ...previous, 1) * 1.1) / 400,
        ) * 400;
    const hasPrevious = previous.some(Boolean);

    const thumbs = meals
        .flatMap((m) => (m.thumbnail ? [m.thumbnail] : []))
        .slice(0, 3);

    const tiles = [
        {
            label: macros.protein
                ? `Protein of ${macros.protein}g`
                : "Protein (g)",
            value: sum(all, "protein"),
            icon: Beef,
            bg: "bg-[#e5b8f6]",
            badge: "bg-[#ee6a9b]",
        },
        {
            label: !target
                ? "Kcal eaten"
                : eaten > target
                  ? "Kcal over"
                  : "Kcal remaining",
            value: target ? Math.abs(target - eaten) : eaten,
            icon: Flame,
            bg: "bg-[#ffab6e]",
            badge: "bg-[#f47b36]",
        },
    ];

    return (
        <>
            <Head title="Dashboard" />
            <div className="flex flex-1 flex-col bg-[#f5f3f7] max-xl:gap-5 max-xl:p-4 text-[#1f1a3d] xl:h-svh xl:flex-none xl:flex-row xl:overflow-hidden dark:bg-[#1c1736] dark:text-[#f6f4ff]">
                {/* Main column */}
                <div className="contents xl:flex xl:min-h-0 xl:min-w-0 xl:flex-1 xl:flex-col xl:gap-7 xl:px-8 xl:py-7">
                    <MobileHeader>
                        <Link
                            href={`/scanner?date=${date}`}
                            aria-label="Scan food"
                            className="grid size-9 shrink-0 place-items-center rounded-full bg-[#fde6ef] text-[#ee5b8c] max-[359px]:hidden dark:bg-[#3a2d62]"
                        >
                            <Camera className="size-4" />
                        </Link>
                    </MobileHeader>

                    <header className="flex items-start justify-between gap-3">
                        <div>
                            <p className="text-xs font-bold text-[#ee5b8c] uppercase md:hidden">
                                Hi, {user.name.split(" ")[0]}
                            </p>
                            <h1 className="text-[26px] leading-tight font-extrabold tracking-tight md:text-2xl">
                                Manage your nutrition
                            </h1>
                            <p className={muted}>
                                You can track all your daily meals and macros
                                from here.
                            </p>
                        </div>
                        <button
                            type="button"
                            aria-label="Toggle light and dark mode"
                            onClick={() =>
                                updateAppearance(
                                    document.documentElement.classList.contains(
                                        "dark",
                                    )
                                        ? "light"
                                        : "dark",
                                )
                            }
                            className={`${card} grid size-10 shrink-0 place-items-center !rounded-full max-md:hidden`}
                        >
                            <Moon className="size-4 dark:hidden" />
                            <Sun className="hidden size-4 dark:block" />
                        </button>
                    </header>

                    {/* Date picker */}
                    <div
                        className={`${card} flex shrink-0 items-center gap-1 px-2 py-2.5`}
                    >
                        <button
                            type="button"
                            aria-label="Previous week"
                            onClick={() => go(add(day, -7))}
                            className={arrow}
                        >
                            <ChevronLeft className="size-4" />
                        </button>

                        {week.map((d) => (
                            <button
                                key={iso(d)}
                                type="button"
                                onClick={() => go(d)}
                                aria-current={
                                    iso(d) === date ? "date" : undefined
                                }
                                className={`min-w-0 flex-1 rounded-2xl py-2 text-center ${
                                    iso(d) === date
                                        ? "bg-[#ee5b8c] text-white"
                                        : "text-[#7d7994] hover:bg-[#f5f3f7] dark:text-[#a9a3c4] dark:hover:bg-[#322a5a]"
                                }`}
                            >
                                <span className="block text-[11px]">
                                    {d.toLocaleDateString("en-US", {
                                        weekday: "short",
                                    })}
                                </span>
                                <b className="block text-sm">{d.getDate()}</b>
                            </button>
                        ))}

                        <button
                            type="button"
                            aria-label="Next week"
                            onClick={() => go(add(day, 7))}
                            className={arrow}
                        >
                            <ChevronRight className="size-4" />
                        </button>
                    </div>

                    <div className="grid gap-5 md:grid-cols-[2fr_1fr]">
                        <section
                            className={`${card} flex items-center justify-between gap-3 p-5 xl:p-7`}
                        >
                            <div>
                                <h2 className="max-w-36 font-bold">
                                    Your plan for the day:
                                </h2>
                                <svg
                                    aria-hidden
                                    viewBox="0 0 100 100"
                                    className="mt-4 size-24 drop-shadow-[0_14px_18px_rgba(170,130,230,0.45)]"
                                >
                                    <defs>
                                        <radialGradient
                                            id="blob"
                                            cx="50%"
                                            cy="30%"
                                            r="75%"
                                        >
                                            <stop
                                                offset="0"
                                                stopColor="#ffc4d6"
                                            />
                                            <stop
                                                offset="0.55"
                                                stopColor="#d996ee"
                                            />
                                            <stop
                                                offset="1"
                                                stopColor="#9d86ea"
                                            />
                                        </radialGradient>
                                    </defs>
                                    <path
                                        fill="url(#blob)"
                                        d="M50 6C60 6 64 18 73 21S94 25 94 38S85 52 85 61S88 85 75 90S58 85 49 86S28 98 19 87S18 68 13 60S2 42 12 33S29 27 34 19S40 6 50 6Z"
                                    />
                                </svg>
                            </div>
                            <div className="flex flex-col items-center gap-1.5">
                                <div
                                    className="grid size-32 place-items-center rounded-full md:size-28"
                                    style={{
                                        background: `conic-gradient(#ff9f4d ${Math.min(100, percent)}%, rgba(125,121,148,0.15) 0)`,
                                    }}
                                >
                                    <div className="grid size-28 place-content-center rounded-full bg-white text-center md:size-24 dark:bg-[#262047]">
                                        <p className="text-2xl font-extrabold">
                                            {eaten.toLocaleString()}
                                        </p>
                                        <p className={muted}>kcal logged</p>
                                    </div>
                                </div>
                                {target ? (
                                    <span className={muted}>
                                        of {target.toLocaleString()} kcal (
                                        {percent}%)
                                    </span>
                                ) : (
                                    <Link
                                        href="/settings/body"
                                        className="rounded-full bg-[#ee5b8c] px-4 py-2 text-xs font-bold text-white"
                                    >
                                        Set up calorie target
                                    </Link>
                                )}
                            </div>
                        </section>

                        <Link
                            href={`/scanner?date=${date}`}
                            className="flex min-h-24 items-center justify-center gap-5 rounded-[36px] md:min-h-44 md:flex-col border border-dashed border-[#c9c5d4] text-xs font-bold uppercase hover:border-[#ee5b8c] dark:border-[#4a4178]"
                        >
                            Add new meal
                            <span
                                className={`${card} grid size-10 place-items-center !rounded-full text-[#ee5b8c]`}
                            >
                                <Plus className="size-5" />
                            </span>
                        </Link>
                    </div>

                    <section className="flex min-h-0 flex-1 flex-col max-xl:order-last max-xl:min-h-80">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 className="font-bold">Calorie trends</h2>
                            <div className={`flex items-center gap-4 ${muted}`}>
                                <span className="flex items-center gap-1.5">
                                    <i className="size-2 rounded-full bg-[#ffb183]" />{" "}
                                    This week
                                </span>
                                {hasPrevious && (
                                    <span className="flex items-center gap-1.5">
                                        <i className="size-2 rounded-full bg-[#ee5b8c]" />{" "}
                                        Previous
                                    </span>
                                )}
                                <span>
                                    {short(week[0])} – {short(week[6])}
                                </span>
                            </div>
                        </div>

                        <div className="mt-4 flex min-h-48 flex-1 gap-3 xl:min-h-0">
                            <div
                                className={`flex flex-col justify-between pb-6 text-right ${muted}`}
                            >
                                {[4, 3, 2, 1, 0].map((n) => (
                                    <span key={n} className="h-0 leading-[0]">
                                        {n
                                            ? `${Number(((max * n) / 4000).toFixed(1))}k`
                                            : 0}
                                    </span>
                                ))}
                            </div>
                            <div className="flex flex-1 flex-col">
                                <div className="relative flex-1">
                                    <div className="absolute inset-0 flex flex-col justify-between">
                                        {[4, 3, 2, 1, 0].map((n) => (
                                            <span
                                                key={n}
                                                className={`border-t border-dashed ${line}`}
                                            />
                                        ))}
                                    </div>
                                    <div className="absolute inset-0 flex">
                                        {week.map((d, i) => (
                                            <button
                                                key={iso(d)}
                                                type="button"
                                                onClick={() => go(d)}
                                                aria-label={`${short(d)}: ${totals[i]} kcal`}
                                                title={`${totals[i]} kcal`}
                                                className="flex flex-1 items-end justify-center gap-1.5"
                                            >
                                                {hasPrevious && (
                                                    <span
                                                        className="w-2.5 rounded-t-full bg-[#ee5b8c]"
                                                        style={{
                                                            height: `${(previous[i] / max) * 100}%`,
                                                        }}
                                                    />
                                                )}
                                                <span
                                                    className="w-2.5 rounded-t-full bg-[#ffb183]"
                                                    style={{
                                                        height: `${(totals[i] / max) * 100}%`,
                                                    }}
                                                />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="flex h-6 items-end">
                                    {week.map((d) => (
                                        <span
                                            key={iso(d)}
                                            className={`flex-1 text-center ${iso(d) === date ? "text-xs font-extrabold" : muted}`}
                                        >
                                            {d.toLocaleDateString("en-US", {
                                                weekday: "short",
                                            })}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </section>
                </div>

                {/* Right column */}
                <aside className="flex flex-col justify-between gap-6 bg-white max-xl:!bg-transparent xl:gap-4 xl:px-7 xl:py-7 xl:min-h-0 xl:w-80 2xl:w-96 xl:shrink-0 xl:overflow-y-auto dark:bg-[#1f193b]">
                    <div className="flex items-center justify-between">
                        <h2 className="font-bold">Quick foods</h2>
                        <Link
                            href={`/foods?date=${date}`}
                            aria-label="Add food"
                            className="flex items-center"
                        >
                            {thumbs.map((src, i) => (
                                <img
                                    key={i}
                                    src={src}
                                    alt=""
                                    className="-mr-2 size-8 rounded-full border-2 border-white object-cover"
                                />
                            ))}
                            <span className="ml-4 grid size-9 place-items-center rounded-full border border-dashed border-[#ee5b8c] text-[#ee5b8c]">
                                <Plus className="size-4" />
                            </span>
                        </Link>
                    </div>

                    <div className="grid shrink-0 grid-cols-2 gap-3 pt-4">
                        {tiles.map((t) => (
                            <div
                                key={t.label}
                                className={`relative rounded-[32px] px-2 pt-8 pb-4 text-center text-[#1f1a3d] ${t.bg}`}
                            >
                                <span
                                    className={`absolute -top-4 left-1/2 grid size-10 -translate-x-1/2 place-items-center rounded-full border-4 border-white text-white dark:border-[#1f193b] ${t.badge}`}
                                >
                                    <t.icon className="size-4" />
                                </span>
                                <p className="text-3xl font-extrabold">
                                    {t.value.toLocaleString()}
                                </p>
                                <p className="text-[10px] font-semibold uppercase">
                                    {t.label}
                                </p>
                                <Link
                                    href={`/diary?date=${date}`}
                                    className="mt-3 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[10px] font-bold uppercase"
                                >
                                    Explore <ArrowRight className="size-3" />
                                </Link>
                            </div>
                        ))}
                    </div>

                    <div className="shrink-0 space-y-2">
                        {(["carbs", "fat"] as const).map((k) => (
                            <div key={k}>
                                <p className="flex justify-between text-xs font-semibold capitalize">
                                    {k}
                                    <span className={muted}>
                                        {sum(all, k)}
                                        {macros[k] ? ` / ${macros[k]}` : ""}g
                                    </span>
                                </p>
                                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#f0edf4] dark:bg-[#322a5a]">
                                    <div
                                        className={`h-full rounded-full ${k === "carbs" ? "bg-[#ffb183]" : "bg-[#c58ae8]"}`}
                                        style={{
                                            width: `${macros[k] ? Math.min(100, (sum(all, k) / macros[k]) * 100) : 0}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>

                    <section className="shrink-0">
                        <div className="flex items-center justify-between">
                            <h2 className="font-bold">Your meals</h2>
                            <Link
                                href={`/diary?date=${date}`}
                                className={`font-bold uppercase ${muted}`}
                            >
                                See full list →
                            </Link>
                        </div>
                        {slots.map((s) => {
                            const found = meals.filter(
                                (m) => m.type === s.type,
                            );
                            const items = found.flatMap((m) => m.items);
                            const thumb = found.find(
                                (m) => m.thumbnail,
                            )?.thumbnail;

                            return (
                                <Link
                                    key={s.type}
                                    href={
                                        found.length
                                            ? `/diary?date=${date}`
                                            : `/scanner?date=${date}`
                                    }
                                    className={`flex items-center gap-3 border-b py-2.5 last:border-b-0 ${line}`}
                                >
                                    <span
                                        className={`grid size-8 place-items-center rounded-full ${s.tone}`}
                                    >
                                        <s.icon className="size-4" />
                                    </span>
                                    <span className="flex-1 text-sm font-semibold">
                                        {s.type}
                                    </span>
                                    {thumb && (
                                        <img
                                            src={thumb}
                                            alt=""
                                            className="-mr-5 size-8 rounded-full object-cover"
                                        />
                                    )}
                                    <span className="grid h-8 min-w-8 place-items-center rounded-full bg-[#f3e4fb] px-2 text-[11px] font-bold text-[#1f1a3d]">
                                        {items.length ? (
                                            sum(items, "kcal")
                                        ) : found.length ? (
                                            "Skip"
                                        ) : (
                                            <Plus className="size-3.5" />
                                        )}
                                    </span>
                                </Link>
                            );
                        })}
                    </section>

                    {/* Grows to fill whatever height is left */}
                    <section
                        className={`shrink-0 rounded-[24px] border px-5 py-4 ${line}`}
                    >
                        <p className={muted}>Weekly average</p>
                        <p className="text-xl font-extrabold">
                            {average.toLocaleString()} kcal
                        </p>
                        <p className={muted}>
                            {logged.length} of 7 days logged
                            {target
                                ? `, ${logged.filter((v) => v <= target).length} within goal`
                                : ""}
                        </p>
                        {!target && (
                            <Link
                                href="/settings/body"
                                className="mt-3 text-sm font-bold text-[#ee5b8c]"
                            >
                                Set up calorie target
                            </Link>
                        )}
                    </section>
                </aside>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: dashboard() }],
};
