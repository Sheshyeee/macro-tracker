import { Head, Link, router } from "@inertiajs/react";
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { EditMeal } from "@/components/edit-meal";
import { diary, scanner } from "@/routes";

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
    macros: { protein?: number; carbs?: number; fat?: number };
};

const card = "rounded-2xl border border-[#eadfbd] bg-white p-5 shadow-sm";
const button =
    "block w-full rounded-xl bg-[#8e2f7a] px-5 py-3 text-center text-sm font-semibold text-white";

const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const add = (d: Date, days: number) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
const sum = (items: Item[], key: "kcal" | "protein" | "carbs" | "fat") =>
    Math.round(items.reduce((total, i) => total + Number(i[key]), 0));
const go = (date: string) =>
    router.get("/diary", { date }, { preserveScroll: true });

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
            router.get("/diary", { date: iso(new Date()) }, { replace: true });
    }, [date]);

    if (!date) return null;

    const day = new Date(`${date}T00:00:00`);
    const start = add(day, -day.getDay());
    const all = meals.flatMap((m) => m.items);
    const kcal = sum(all, "kcal");
    const logged = meals.filter((m) => m.items.length);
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
            <div className="min-h-full bg-[#faf6ea] p-4 text-[#2a0044]">
                <div className="mx-auto max-w-5xl space-y-4">
                    <div
                        className={`${card} flex items-center justify-between !p-2`}
                    >
                        <button
                            aria-label="Previous week"
                            onClick={() => go(iso(add(day, -7)))}
                            className="p-2"
                        >
                            <ChevronLeft className="size-4" />
                        </button>
                        {Array.from({ length: 7 }, (_, i) => add(start, i)).map(
                            (d) => (
                                <button
                                    key={iso(d)}
                                    onClick={() => go(iso(d))}
                                    aria-pressed={iso(d) === date}
                                    className={`rounded-xl px-2 py-2 text-center text-xs sm:px-3 ${iso(d) === date ? "bg-[#8e2f7a] text-white" : ""}`}
                                >
                                    {d.toLocaleDateString("en-US", {
                                        weekday: "short",
                                    })}
                                    <span className="block font-bold">
                                        {d.getDate()}
                                    </span>
                                    <span
                                        className={`mx-auto mt-1 block size-1 rounded-full ${loggedDays.includes(iso(d)) ? "bg-current" : ""}`}
                                    />
                                </button>
                            ),
                        )}
                        <button
                            aria-label="Next week"
                            onClick={() => go(iso(add(day, 7)))}
                            className="p-2"
                        >
                            <ChevronRight className="size-4" />
                        </button>
                    </div>

                    <div className="grid items-start gap-4 lg:grid-cols-[2fr_3fr]">
                        <div className={`${card} space-y-4`}>
                            <div>
                                <h1 className="font-bold">
                                    {day.toLocaleDateString("en-US", {
                                        weekday: "long",
                                        month: "short",
                                        day: "numeric",
                                    })}
                                </h1>
                                <p className="text-xs">
                                    {logged.length}{" "}
                                    {logged.length === 1 ? "meal" : "meals"}{" "}
                                    logged
                                </p>
                            </div>
                            <div
                                className="mx-auto grid size-44 place-items-center rounded-full"
                                style={{
                                    background: `conic-gradient(#520066 ${target ? Math.min(100, (kcal / target) * 100) : 0}%, #f0e6cc 0)`,
                                }}
                            >
                                <div className="grid size-36 place-content-center rounded-full bg-white text-center">
                                    <p className="text-3xl font-bold">
                                        {kcal.toLocaleString()}
                                    </p>
                                    <p className="text-xs">kcal logged</p>
                                </div>
                            </div>
                            {target ? (
                                <p className="text-center text-sm">
                                    Target {target.toLocaleString()} kcal,{" "}
                                    {Math.abs(target - kcal).toLocaleString()}{" "}
                                    {kcal > target ? "over" : "remaining"}
                                    <Link
                                        href="/settings/body"
                                        className="ml-2 underline"
                                    >
                                        Change
                                    </Link>
                                </p>
                            ) : (
                                <Link href="/settings/body" className={button}>
                                    Set up calorie target
                                </Link>
                            )}
                            <div className="grid grid-cols-3 gap-2 text-center">
                                {(["protein", "carbs", "fat"] as const).map(
                                    (k) => (
                                        <div
                                            key={k}
                                            className="rounded-xl bg-[#f5ecd3] p-3"
                                        >
                                            <p className="text-xs capitalize">
                                                {k}
                                            </p>
                                            <p className="font-bold">
                                                {sum(all, k)}g
                                            </p>
                                            {macros[k] != null && (
                                                <p className="text-xs">
                                                    of {macros[k]}g
                                                </p>
                                            )}
                                        </div>
                                    ),
                                )}
                            </div>
                            <Link href={scanner()} className={button}>
                                Scan food to diary
                            </Link>
                        </div>

                        <div className="space-y-4">
                            <div className={`${card} space-y-3`}>
                                <input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    aria-label="Search foods"
                                    placeholder="Search logged foods"
                                    className="w-full rounded-xl bg-[#f5ecd3] px-3 py-2 text-sm"
                                />
                                <div className="flex flex-wrap gap-2">
                                    {[
                                        "All",
                                        "Breakfast",
                                        "Lunch",
                                        "Dinner",
                                        "Snacks",
                                    ].map((f) => (
                                        <button
                                            key={f}
                                            onClick={() => setFilter(f)}
                                            aria-pressed={filter === f}
                                            className={`rounded-full px-4 py-1.5 text-xs font-semibold ${filter === f ? "bg-[#8e2f7a] text-white" : "bg-[#f5ecd3]"}`}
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
                                        className={`${card} flex items-center justify-between text-sm`}
                                    >
                                        <span>{m.type} skipped</span>
                                        <button
                                            onClick={() =>
                                                router.delete(
                                                    `/diary/${m.id}`,
                                                    { preserveScroll: true },
                                                )
                                            }
                                            className="font-semibold text-[#8e2f7a]"
                                        >
                                            Undo
                                        </button>
                                    </div>
                                ) : (
                                    <div key={m.id} className={card}>
                                        <div className="flex items-center gap-3 border-b border-[#eadfbd] pb-3">
                                            {m.thumbnail && (
                                                <img
                                                    src={m.thumbnail}
                                                    alt=""
                                                    className="size-10 rounded-lg object-cover"
                                                />
                                            )}
                                            <div className="flex-1">
                                                <p className="text-sm font-bold">
                                                    {m.type}{" "}
                                                    <span className="text-xs font-normal">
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
                                                <p className="text-xs font-semibold text-[#8e2f7a]">
                                                    {sum(m.items, "kcal")} kcal,
                                                    P {sum(m.items, "protein")}
                                                    g, C {sum(m.items, "carbs")}
                                                    g, F {sum(m.items, "fat")}g
                                                </p>
                                            </div>
                                            <button
                                                aria-label={`Edit ${m.type}`}
                                                onClick={() => setEditing(m)}
                                                className="p-2"
                                            >
                                                <Pencil className="size-4" />
                                            </button>
                                            <button
                                                aria-label={`Delete ${m.type}`}
                                                onClick={() =>
                                                    window.confirm(
                                                        "Delete this meal?",
                                                    ) &&
                                                    router.delete(
                                                        `/diary/${m.id}`,
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                                className="p-2"
                                            >
                                                <Trash2 className="size-4" />
                                            </button>
                                        </div>
                                        {m.items.map((i, x) => (
                                            <div
                                                key={x}
                                                className="flex justify-between pt-2 text-xs"
                                            >
                                                <span>
                                                    {i.name} (
                                                    {Math.round(i.grams)}g)
                                                </span>
                                                <span className="font-bold">
                                                    {Math.round(i.kcal)} kcal
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                ),
                            )}

                            {missing.map((t) => (
                                <div
                                    key={t}
                                    className={`${card} space-y-3 border-dashed text-center`}
                                >
                                    <p className="text-sm font-bold">
                                        No {t.toLowerCase()} logged
                                    </p>
                                    <Link
                                        href={`/scanner?meal=${t}&date=${date}`}
                                        className={button}
                                    >
                                        Add{" "}
                                        {t === "Snacks"
                                            ? "snack"
                                            : t.toLowerCase()}
                                    </Link>
                                    <button
                                        onClick={() =>
                                            router.post(
                                                "/diary/skip",
                                                { type: t, date },
                                                { preserveScroll: true },
                                            )
                                        }
                                        className="text-xs font-semibold underline"
                                    >
                                        I skipped this meal
                                    </button>
                                </div>
                            ))}

                            {!shown.length && !missing.length && (
                                <p className="text-center text-sm">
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
