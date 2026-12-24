import { Head, Link, router } from "@inertiajs/react";
import { Check, Plus, Search, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { MobileHeader } from "@/components/mobile-header";

type Food = {
    name: string;
    category: string;
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
};

// Typical values per 100 g
const base: Food[] = (
    [
        ["Grilled chicken breast", "Poultry", 165, 31, 0, 3.6],
        ["Chicken thigh, cooked", "Poultry", 209, 26, 0, 11],
        ["Cooked white rice", "Grains", 130, 2.7, 28, 0.3],
        ["Cooked brown rice", "Grains", 112, 2.3, 24, 0.8],
        ["Rolled oats", "Grains", 389, 17, 66, 7],
        ["White bread", "Grains", 265, 9, 49, 3.2],
        ["Salmon, cooked", "Fish", 208, 20, 0, 13],
        ["Canned tuna in water", "Fish", 116, 26, 0, 0.8],
        ["Banana", "Fruits", 89, 1.1, 23, 0.3],
        ["Apple", "Fruits", 52, 0.3, 14, 0.2],
        ["Avocado", "Fruits", 160, 2, 9, 15],
        ["Steamed broccoli", "Vegetables", 35, 2.4, 7, 0.4],
        ["Carrot", "Vegetables", 41, 0.9, 10, 0.2],
        ["Whole milk", "Dairy", 61, 3.2, 4.8, 3.3],
        ["Greek yogurt, plain", "Dairy", 59, 10, 3.6, 0.4],
        ["Boiled egg", "Protein", 155, 13, 1.1, 11],
        ["Lean ground beef, cooked", "Protein", 250, 26, 0, 15],
    ] as const
).map(([name, category, kcal, protein, carbs, fat]) => ({
    name,
    category,
    kcal,
    protein,
    carbs,
    fat,
}));

const types = ["Breakfast", "Lunch", "Snacks", "Dinner"];
const card =
    "rounded-[28px] bg-white p-4 md:p-5 shadow-[0_10px_30px_rgba(60,40,90,0.06)] dark:bg-[#262047] dark:shadow-none";
const chip = "shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-bold";
const idle =
    "bg-[#f5f3f7] text-[#7d7994] dark:bg-[#322a5a] dark:text-[#cbc6e0]";
const pad = (n: number) => String(n).padStart(2, "0");

export default function AddFood() {
    const params = new URLSearchParams(
        typeof window === "undefined" ? "" : window.location.search,
    );
    const [foods, setFoods] = useState(base);
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("All");
    const [selected, setSelected] = useState(base[0]);
    const [grams, setGrams] = useState(150);
    const [type, setType] = useState(params.get("meal") ?? "Lunch");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const [plate, setPlate] = useState<(Food & { grams: number })[]>([]);

    const list = foods.filter(
        (f) =>
            (category === "All" || f.category === category) &&
            f.name.toLowerCase().includes(query.trim().toLowerCase()),
    );
    const part = (v: number) => Math.round((v * grams) / 10) / 10;

    const current = () => ({
        ...selected,
        name: selected.name.slice(0, 60),
        grams,
        kcal: Math.round(part(selected.kcal)),
        protein: part(selected.protein),
        carbs: part(selected.carbs),
        fat: part(selected.fat),
    });
    // With an empty plate, saving adds just the selected food
    const meal = plate.length ? plate : [current()];
    const total = meal.reduce((t, f) => t + f.kcal, 0);

    async function askAi() {
        setBusy(true);
        setError("");
        try {
            const token =
                document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? "";
            const res = await fetch("/foods/lookup", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                    "X-XSRF-TOKEN": decodeURIComponent(token),
                },
                body: JSON.stringify({ query }),
            });
            if (!res.ok) throw new Error();
            const food: Food = await res.json();
            setFoods((f) => [food, ...f]);
            setSelected(food);
            setQuery("");
            setCategory("All");
            toast.success("Estimate ready", { description: food.name });
        } catch {
            setError("Couldn’t find that food. Try a more specific name.");
            toast.error("Couldn't find that food", {
                description: "Try a more specific name.",
            });
        } finally {
            setBusy(false);
        }
    }

    function save() {
        const now = new Date();
        const date =
            params.get("date") ??
            `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
        router.post(
            "/diary",
            {
                type,
                eaten_at: `${date} ${pad(now.getHours())}:${pad(now.getMinutes())}:00`,
                items: meal.map(({ category: _, ...item }) => item),
            },
            {
                onStart: () => setBusy(true),
                onFinish: () => setBusy(false),
                onSuccess: () =>
                    toast.success(
                        meal.length === 1 ? "Food added" : "Foods added",
                    ),
                onError: (e) => {
                    setError(Object.values(e)[0]);
                    toast.error("Couldn't add the food", {
                        description: Object.values(e)[0],
                    });
                },
            },
        );
    }

    return (
        <>
            <Head title="Add Food" />
            <div className="flex flex-1 flex-col bg-[#f5f3f7] p-4 text-[#1f1a3d] md:px-10 md:py-8 dark:bg-[#1c1736] dark:text-[#f6f4ff]">
                <div className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-4 md:gap-6">
                    <MobileHeader />

                    <header className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-bold text-[#ee5b8c] uppercase">
                                Food database
                            </p>
                            <h1 className="text-2xl font-extrabold">
                                Add food manually
                            </h1>
                            <p className="text-xs text-[#7d7994]">
                                Search a food and pick your portion in grams.
                            </p>
                        </div>
                    </header>

                    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(17rem,2fr)]">
                        <section
                            className={`${card} flex min-w-0 flex-col gap-3`}
                        >
                            <label className="flex items-center gap-3 rounded-full border-2 border-[#f7bdd0] px-4 py-2.5 dark:border-[#7a3b76]">
                                <Search className="size-4 text-[#7d7994]" />
                                <input
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    maxLength={60}
                                    placeholder="Search foods (e.g. chicken breast, avocado)"
                                    className="w-full bg-transparent text-sm outline-none"
                                />
                            </label>
                            <div className="flex shrink-0 gap-2 overflow-x-auto">
                                {[
                                    "All",
                                    ...new Set(foods.map((f) => f.category)),
                                ].map((c) => (
                                    <button
                                        key={c}
                                        type="button"
                                        onClick={() => setCategory(c)}
                                        className={`${chip} ${c === category ? "bg-[#dda8f0] text-[#1f1a3d]" : idle}`}
                                    >
                                        {c}
                                    </button>
                                ))}
                            </div>
                            <div className="max-h-[45svh] overflow-y-auto lg:max-h-[calc(100svh-19rem)] lg:min-h-64">
                                {list.map((f) => (
                                    <button
                                        key={f.name}
                                        type="button"
                                        onClick={() => {
                                            setSelected(f);
                                            // On narrow screens the portion card sits below the list
                                            if (window.innerWidth < 1024)
                                                document
                                                    .getElementById("portion")
                                                    ?.scrollIntoView({
                                                        behavior: "smooth",
                                                    });
                                        }}
                                        className={`flex w-full items-center justify-between gap-3 rounded-2xl border-b border-[#ece9f1] px-3 py-2.5 text-left dark:border-[#383060] ${f === selected ? "bg-[#f6e6fb] dark:bg-[#3a2d62]" : ""}`}
                                    >
                                        <span>
                                            <span className="block text-[13px] font-bold">
                                                {f.name}{" "}
                                                <span className="text-xs font-normal text-[#7d7994]">
                                                    · {f.category}
                                                </span>
                                            </span>
                                            <span className="text-[11px] text-[#7d7994]">
                                                {f.kcal} kcal / 100g · P{" "}
                                                {f.protein}g · C {f.carbs}g · F{" "}
                                                {f.fat}g
                                            </span>
                                        </span>
                                        <span
                                            className={`grid size-7 shrink-0 place-items-center rounded-full ${f === selected ? "bg-[#ee5b8c] text-white" : idle}`}
                                        >
                                            <Check className="size-3.5" />
                                        </span>
                                    </button>
                                ))}
                                {query.trim().length > 1 && (
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={askAi}
                                        className={`${chip} mx-auto mt-3 flex items-center gap-2 ${idle}`}
                                    >
                                        <Sparkles className="size-4" />{" "}
                                        {busy
                                            ? "Searching…"
                                            : `Estimate “${query.trim()}” with AI`}
                                    </button>
                                )}
                            </div>
                        </section>

                        <section
                            id="portion"
                            className={`${card} min-w-0 scroll-mt-3 space-y-3 max-md:scroll-mt-24 lg:sticky lg:top-3 lg:max-h-[calc(100svh-1.5rem)] lg:overflow-y-auto`}
                        >
                            <div className="rounded-3xl bg-[#e5b8f6] px-4 py-3 text-[#1f1a3d]">
                                <p className="text-xs uppercase">
                                    Selected food
                                </p>
                                <p className="font-bold">{selected.name}</p>
                                <p className="text-2xl font-extrabold">
                                    {Math.round(part(selected.kcal))}{" "}
                                    <span className="text-sm font-normal">
                                        kcal
                                    </span>
                                </p>
                            </div>
                            <label className="block text-xs font-semibold">
                                Portion weight (grams)
                                <input
                                    type="number"
                                    min={0}
                                    max={5000}
                                    value={grams || ""}
                                    onChange={(e) =>
                                        setGrams(
                                            Math.min(
                                                5000,
                                                Math.max(
                                                    0,
                                                    Number(e.target.value),
                                                ),
                                            ),
                                        )
                                    }
                                    className={`mt-1 w-full rounded-full px-4 py-2 text-sm font-bold ${idle}`}
                                />
                            </label>
                            <div className="grid grid-cols-4 gap-2">
                                {[50, 100, 150, 200].map((g) => (
                                    <button
                                        key={g}
                                        type="button"
                                        onClick={() => setGrams(g)}
                                        className={`${chip} ${g === grams ? "bg-[#ff9f4d] text-white" : idle}`}
                                    >
                                        {g}g
                                    </button>
                                ))}
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-center text-[#1f1a3d]">
                                {(
                                    [
                                        [
                                            "Protein",
                                            selected.protein,
                                            "bg-[#f3e4fb]",
                                        ],
                                        [
                                            "Carbs",
                                            selected.carbs,
                                            "bg-[#ffeadb]",
                                        ],
                                        ["Fat", selected.fat, "bg-[#fde6ef]"],
                                    ] as const
                                ).map(([label, v, bg]) => (
                                    <p
                                        key={label}
                                        className={`rounded-2xl py-2 text-xs ${bg}`}
                                    >
                                        {label}
                                        <b className="block text-base">
                                            {part(v)}g
                                        </b>
                                    </p>
                                ))}
                            </div>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {types.map((t) => (
                                    <button
                                        key={t}
                                        type="button"
                                        onClick={() => setType(t)}
                                        className={`rounded-full py-2 text-xs font-bold ${t === type ? "bg-[#1f1a3d] text-white dark:bg-[#7a3b76]" : idle}`}
                                    >
                                        {t}
                                    </button>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={() => setPlate([...plate, current()])}
                                disabled={!grams || plate.length >= 30}
                                className={`flex w-full items-center justify-center gap-2 rounded-full py-2 text-xs font-bold disabled:opacity-50 ${idle}`}
                            >
                                <Plus className="size-4" /> Add another food to
                                this meal
                            </button>
                            {plate.length > 0 && (
                                <ul className="max-h-40 overflow-y-auto">
                                    {plate.map((f, i) => (
                                        <li
                                            key={i}
                                            className="flex items-center justify-between gap-3 border-b border-[#ece9f1] py-2 text-xs dark:border-[#383060]"
                                        >
                                            <span className="min-w-0 flex-1 truncate font-bold">
                                                {f.name}
                                            </span>
                                            <span className="text-[#7d7994]">
                                                {f.grams}g · {f.kcal} kcal
                                            </span>
                                            <button
                                                type="button"
                                                aria-label={`Remove ${f.name}`}
                                                onClick={() =>
                                                    setPlate(
                                                        plate.filter(
                                                            (_, n) => n !== i,
                                                        ),
                                                    )
                                                }
                                            >
                                                <X className="size-4 text-[#ee5b8c]" />
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            {error && (
                                <p
                                    role="alert"
                                    className="text-xs text-red-500"
                                >
                                    {error}
                                </p>
                            )}
                            <button
                                type="button"
                                onClick={save}
                                disabled={busy || (!plate.length && !grams)}
                                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#ee5b8c] py-2.5 text-sm font-bold text-white disabled:opacity-50"
                            >
                                <Check className="size-4" /> Save{" "}
                                {type.toLowerCase()} ({meal.length}{" "}
                                {meal.length === 1 ? "food" : "foods"}, {total}{" "}
                                kcal)
                            </button>
                        </section>
                    </div>
                </div>
            </div>
        </>
    );
}

AddFood.layout = { breadcrumbs: [{ title: "Add Food", href: "/foods" }] };
