import { Head, Link, router } from "@inertiajs/react";
import {
    Camera,
    ChevronLeft,
    ChevronRight,
    Pencil,
    Plus,
    Search,
    Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { EditMeal } from "@/components/edit-meal";
import { diary } from "@/routes";
import { MobileHeader } from "@/components/mobile-header";
import { getSelectedDate, setSelectedDate } from "@/lib/selected-date";

type Macro = "protein" | "carbs" | "fat";
type Item = {
    name: string;
    grams: number;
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
    loggedDays: string[];
    target: number | null;
    macros: Partial<Record<Macro, number>>;
};

const card =
    "rounded-[28px] bg-white shadow-[0_10px_30px_rgba(60,40,90,0.06)] dark:bg-[#262047] dark:shadow-none";
const muted = "text-xs text-[#7d7994] dark:text-[#a9a3c4]";
const line = "border-[#ece9f1] dark:border-[#383060]";
const soft = "bg-[#f5f3f7] dark:bg-[#322a5a]";
const bars: Record<Macro, [string, string]> = {
    protein: ["bg-[#a98bd6]", "bg-[#f3e4fb]"],
    carbs: ["bg-[#ff9f4d]", "bg-[#ffeadb]"],
    fat: ["bg-[#ee5b8c]", "bg-[#fde6ef]"],
};

const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const add = (d: Date, days: number) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
const sum = (items: Item[], key: "kcal" | Macro) =>
    Math.round(items.reduce((t, i) => t + Number(i[key]), 0));
const go = (date: string) =>
    router.get("/diary", { date }, { preserveScroll: true });
const remove = (id: number, success: string, failure: string) =>
    router.delete(`/diary/${id}`, {
        preserveScroll: true,
        onSuccess: () => toast.success(success),
        onError: () => toast.error(failure),
    });
const skip = (type: string, date: string) =>
    router.post(
        "/diary/skip",
        { type, date },
        {
            preserveScroll: true,
            onSuccess: () => toast.success("Meal marked as skipped"),
            onError: (errors) =>
                toast.error("Couldn't skip the meal", {
                    description: Object.values(errors)[0],
                }),
        },
    );

export default function Diary({
    date,
    meals,
    loggedDays,
    target,
    macros,
}: Props) {
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("All");
    const [editing, setEditing] = useState<Meal | null>(null);

    // Use the device's date, not the server's timezone
    useEffect(() => {
        if (!date)
            router.get(
                "/diary",
                { date: getSelectedDate() },
                { replace: true },
            );
    }, [date]);

    // Remember the day being viewed, so scanned food goes there
    useEffect(() => {
        if (date) setSelectedDate(date);
    }, [date]);

    if (!date) return null;

    const day = new Date(`${date}T00:00:00`);
    const start = add(day, -day.getDay());
    const all = meals.flatMap((m) => m.items);
    const kcal = sum(all, "kcal");
    const logged = meals.filter((m) => m.items.length).length;
    const left = target ? Math.abs(target - kcal).toLocaleString() : "";
    const leftLabel = target && kcal > target ? "Over by" : "Remaining";
    const shown = meals.filter(
        (m) =>
            (filter === "All" || m.type === filter) &&
            (!search ||
                m.items.some((i) =>
                    i.name.toLowerCase().includes(search.toLowerCase()),
                )),
    );
    const missing =
        search || date > iso(new Date())
            ? []
            : ["Breakfast", "Lunch", "Dinner", "Snacks"].filter(
                  (t) =>
                      (filter === "All" ? t !== "Snacks" : filter === t) &&
                      !meals.some((m) => m.type === t),
              );

    return (
        <>
            <Head title="Food Diary" />
            <div className="flex-1 bg-[#f5f3f7] p-4 text-[#1f1a3d] md:px-10 md:py-8 dark:bg-[#1c1736] dark:text-[#f6f4ff]">
                <div className="mx-auto max-w-5xl space-y-5">
                    <MobileHeader />

                    <header className="flex items-center justify-between gap-3">
                        <div>
                            <p className="text-xs font-bold text-[#ee5b8c] uppercase">
                                Food diary
                            </p>
                            <h1 className="text-2xl font-extrabold">
                                Your daily meal log
                            </h1>
                            <p className={`${muted} max-sm:hidden`}>
                                Review what you’ve logged and balance your
                                remaining calories.
                            </p>
                        </div>
                        <Link
                            href={`/foods?date=${date}`}
                            className="flex shrink-0 items-center gap-2 rounded-full bg-[#ee5b8c] px-5 py-3 text-xs font-bold text-white shadow-[0_8px_20px_rgba(238,91,140,0.35)]"
                        >
                            <Plus className="size-4" /> Log meal
                        </Link>
                    </header>

                    <div
                        className={`${card} flex items-center gap-1 p-2 md:p-3`}
                    >
                        <button
                            type="button"
                            aria-label="Previous week"
                            onClick={() => go(iso(add(day, -7)))}
                            className="p-1"
                        >
                            <ChevronLeft className="size-4" />
                        </button>
                        {Array.from({ length: 7 }, (_, i) => add(start, i)).map(
                            (d) => (
                                <button
                                    key={iso(d)}
                                    type="button"
                                    onClick={() => go(iso(d))}
                                    aria-pressed={iso(d) === date}
                                    className="flex min-w-0 flex-1 justify-center"
                                >
                                    <span
                                        className={`w-full max-w-11 rounded-2xl py-1.5 text-[10px] ${iso(d) === date ? "bg-[#ee5b8c] text-white" : "text-[#7d7994] dark:text-[#a9a3c4]"}`}
                                    >
                                        {d.toLocaleDateString("en-US", {
                                            weekday: "short",
                                        })}
                                        <b className="block text-xs">
                                            {d.getDate()}
                                        </b>
                                        <span
                                            className={`mx-auto mt-0.5 block size-1.5 rounded-full ${loggedDays.includes(iso(d)) ? (iso(d) === date ? "bg-white" : "bg-[#ff9f4d]") : ""}`}
                                        />
                                    </span>
                                </button>
                            ),
                        )}
                        <button
                            type="button"
                            aria-label="Next week"
                            onClick={() => go(iso(add(day, 7)))}
                            className="p-1"
                        >
                            <ChevronRight className="size-4" />
                        </button>
                    </div>

                    <div className="grid items-start gap-5 lg:grid-cols-[2fr_3fr]">
                        <section
                            className={`${card} space-y-5 p-5 lg:sticky lg:top-4`}
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <h2 className="font-bold">
                                        {day.toLocaleDateString("en-US", {
                                            weekday: "long",
                                            month: "short",
                                            day: "numeric",
                                        })}
                                    </h2>
                                    <p className={muted}>
                                        {logged}{" "}
                                        {logged === 1 ? "meal" : "meals"} logged
                                    </p>
                                </div>
                                {target && (
                                    <span className="text-xs font-bold text-[#f47b36]">
                                        {left} {kcal > target ? "over" : "left"}
                                    </span>
                                )}
                            </div>
                            <div
                                className="mx-auto grid size-40 place-items-center rounded-full"
                                style={{
                                    background: `conic-gradient(#ff9f4d ${target ? Math.min(100, (kcal / target) * 100) : 0}%, rgba(125,121,148,0.15) 0)`,
                                }}
                            >
                                <div className="grid size-35 place-content-center rounded-full bg-white text-center dark:bg-[#262047]">
                                    <p className="text-3xl font-extrabold">
                                        {kcal.toLocaleString()}
                                    </p>
                                    <p className={muted}>kcal logged</p>
                                </div>
                            </div>
                            {target ? (
                                <div
                                    className={`flex justify-center gap-8 border-t pt-3 text-center ${line}`}
                                >
                                    <Link href="/settings/body">
                                        <span className={`block ${muted}`}>
                                            Daily target ✎
                                        </span>
                                        <b className="text-sm">
                                            {target.toLocaleString()} kcal
                                        </b>
                                    </Link>
                                    <p>
                                        <span className={`block ${muted}`}>
                                            {leftLabel}
                                        </span>
                                        <b className="text-sm text-[#f47b36]">
                                            {left} kcal
                                        </b>
                                    </p>
                                </div>
                            ) : (
                                <Link
                                    href="/settings/body"
                                    className="block text-center text-sm font-bold text-[#ee5b8c]"
                                >
                                    Set up calorie target
                                </Link>
                            )}
                            <div className="space-y-3">
                                {(["protein", "carbs", "fat"] as const).map(
                                    (k) => (
                                        <div key={k}>
                                            <p className="flex justify-between text-xs font-semibold capitalize">
                                                {k}
                                                <span>
                                                    {sum(all, k)}g
                                                    {macros[k] != null && (
                                                        <span className={muted}>
                                                            {" "}
                                                            / {macros[k]}g
                                                        </span>
                                                    )}
                                                </span>
                                            </p>
                                            <div
                                                className={`mt-1 h-2 overflow-hidden rounded-full dark:bg-[#322a5a] ${bars[k][1]}`}
                                            >
                                                <div
                                                    className={`h-full rounded-full ${bars[k][0]}`}
                                                    style={{
                                                        width: `${macros[k] ? Math.min(100, (sum(all, k) / macros[k]) * 100) : 0}%`,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    ),
                                )}
                            </div>
                            <Link
                                href={`/scanner?date=${date}`}
                                className="flex items-center justify-center gap-2 rounded-full bg-[#ff9f4d] py-3 text-xs font-bold text-white"
                            >
                                <Camera className="size-4" /> Scan food to diary
                            </Link>
                        </section>

                        <div className="min-w-0 space-y-4">
                            <div className={`${card} space-y-3 p-4`}>
                                <label
                                    className={`flex items-center gap-2 rounded-full px-4 py-2.5 ${soft}`}
                                >
                                    <Search className="size-4 text-[#7d7994]" />
                                    <input
                                        value={search}
                                        onChange={(e) =>
                                            setSearch(e.target.value)
                                        }
                                        aria-label="Search logged foods"
                                        placeholder="Filter logged foods"
                                        className="w-full bg-transparent text-sm outline-none"
                                    />
                                </label>
                                <div className="flex gap-2 overflow-x-auto">
                                    {[
                                        "All",
                                        "Breakfast",
                                        "Lunch",
                                        "Dinner",
                                        "Snacks",
                                    ].map((f) => (
                                        <button
                                            key={f}
                                            type="button"
                                            onClick={() => setFilter(f)}
                                            aria-pressed={filter === f}
                                            className={`shrink-0 rounded-full px-4 py-1.5 text-[11px] font-bold ${filter === f ? "bg-[#ee5b8c] text-white" : `${soft} text-[#7d7994] dark:text-[#cbc6e0]`}`}
                                        >
                                            {f}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {shown.map((m) =>
                                !m.items.length ? (
                                    <div
                                        key={m.id}
                                        className={`${card} flex items-center justify-between px-5 py-4 text-sm`}
                                    >
                                        <span className={muted}>
                                            {m.type} skipped
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                remove(
                                                    m.id,
                                                    "Skip undone",
                                                    "Couldn't undo the skip",
                                                )
                                            }
                                            className="text-xs font-bold text-[#ee5b8c]"
                                        >
                                            Undo
                                        </button>
                                    </div>
                                ) : (
                                    <article
                                        key={m.id}
                                        className={`${card} p-4`}
                                    >
                                        <div
                                            className={`flex items-center gap-3 border-b pb-3 ${line}`}
                                        >
                                            {m.thumbnail ? (
                                                <img
                                                    src={m.thumbnail}
                                                    alt=""
                                                    className="size-11 rounded-full object-cover"
                                                />
                                            ) : (
                                                <span
                                                    className={`grid size-11 shrink-0 place-items-center rounded-full font-bold ${soft}`}
                                                >
                                                    {m.type[0]}
                                                </span>
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-bold">
                                                    {m.type}{" "}
                                                    <span
                                                        className={`font-normal ${muted}`}
                                                    >
                                                        ·{" "}
                                                        {new Date(
                                                            m.eaten_at,
                                                        ).toLocaleTimeString(
                                                            [],
                                                            {
                                                                hour: "numeric",
                                                                minute: "2-digit",
                                                            },
                                                        )}
                                                    </span>
                                                </p>
                                                <p className={muted}>
                                                    <b className="text-[#ee5b8c]">
                                                        {sum(m.items, "kcal")}{" "}
                                                        kcal
                                                    </b>{" "}
                                                    · P{" "}
                                                    {sum(m.items, "protein")}g ·
                                                    C {sum(m.items, "carbs")}g ·
                                                    F {sum(m.items, "fat")}g
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                aria-label={`Edit ${m.type}`}
                                                onClick={() => setEditing(m)}
                                                className="p-2 text-[#7d7994]"
                                            >
                                                <Pencil className="size-4" />
                                            </button>
                                            <button
                                                type="button"
                                                aria-label={`Delete ${m.type}`}
                                                onClick={() =>
                                                    window.confirm(
                                                        "Delete this meal?",
                                                    ) &&
                                                    remove(
                                                        m.id,
                                                        "Entry deleted",
                                                        "Couldn't delete the entry",
                                                    )
                                                }
                                                className="p-2 text-[#7d7994] hover:text-[#ee5b8c]"
                                            >
                                                <Trash2 className="size-4" />
                                            </button>
                                        </div>
                                        {m.items.map((i, x) => (
                                            <div
                                                key={x}
                                                className={`flex justify-between gap-3 border-b py-2 text-xs last:border-b-0 last:pb-0 ${line}`}
                                            >
                                                <span>
                                                    {i.name} (
                                                    {Math.round(i.grams)}g)
                                                </span>
                                                <b className="shrink-0">
                                                    {Math.round(i.kcal)} kcal
                                                </b>
                                            </div>
                                        ))}
                                    </article>
                                ),
                            )}

                            {missing.map((t) => (
                                <div
                                    key={t}
                                    className="rounded-[28px] border border-dashed border-[#c9c5d4] p-4 text-center dark:border-[#4a4178]"
                                >
                                    <p className="text-sm font-bold">
                                        No {t.toLowerCase()} logged
                                    </p>
                                    <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs font-bold">
                                        <Link
                                            href={`/scanner?meal=${t}&date=${date}`}
                                            className="rounded-full bg-[#ee5b8c] px-4 py-2 text-white"
                                        >
                                            Scan
                                        </Link>
                                        <Link
                                            href={`/foods?meal=${t}&date=${date}`}
                                            className={`rounded-full px-4 py-2 ${card}`}
                                        >
                                            Add manually
                                        </Link>
                                        <button
                                            type="button"
                                            onClick={() => skip(t, date)}
                                            className={`px-2 py-2 underline ${muted}`}
                                        >
                                            I skipped it
                                        </button>
                                    </div>
                                </div>
                            ))}

                            {!shown.length && !missing.length && (
                                <p className={`py-4 text-center ${muted}`}>
                                    No meals to show.
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
            {editing && (
                <EditMeal
                    key={editing.id}
                    meal={editing}
                    onClose={() => setEditing(null)}
                />
            )}
        </>
    );
}

Diary.layout = {
    breadcrumbs: [{ title: "Food Diary", href: diary() }],
};
