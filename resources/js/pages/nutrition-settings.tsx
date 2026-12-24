import { Head, Link, useForm, usePage } from "@inertiajs/react";
import {
    LogOut,
    Monitor,
    Moon,
    Save,
    Sun,
    Trash2,
    Calculator,
    UserRound,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { useAppearance } from "@/hooks/use-appearance";
import { useUnsavedWarning } from "@/hooks/use-unsaved-warning";
import { logout } from "@/routes";
import { MobileHeader } from "@/components/mobile-header";
import AccountEmail from "@/components/account-email";
import DeleteUser from "@/components/delete-user";
type Profile = {
    sex?: string;
    age?: number;
    height?: number;
    weight?: number;
    goal?: string;
    goal_style?: string;
    experience?: string;
    diet?: string;
    meals?: number;
    body_fat?: number | null;
    plant_based?: boolean;
    goal_weight?: number | null;
    routine?: string;
    exercise?: string;
    days?: number;
    minutes?: number;
    auto?: boolean;
    protein?: number;
    carbs?: number;
    fat?: number;
    result?: { maintain: number; weekly_kg?: number; fiber?: number };
    weights?: { date: string; kg: number }[];
};

const card =
    "@container space-y-4 rounded-[28px] bg-white p-5 shadow-[0_10px_30px_rgba(60,40,90,0.06)] sm:p-6 dark:bg-[#262047] dark:shadow-none";
const muted = "text-xs text-[#7d7994] dark:text-[#a9a3c4]";
// 16px text on phones stops iOS from zooming into a focused box
const field =
    "mt-1.5 block h-11 w-full min-w-0 rounded-2xl border border-transparent bg-[#f5f3f7] px-3 text-base font-semibold text-[#1f1a3d] outline-none placeholder:font-normal placeholder:text-[#7d7994] focus:border-[#ee5b8c] md:text-sm dark:bg-[#322a5a] dark:text-[#f6f4ff] dark:placeholder:text-[#a9a3c4]";
const labelText = "block text-xs font-bold text-[#7d7994] dark:text-[#a9a3c4]";
const track = "grid grid-cols-3 gap-1 rounded-full bg-[#f5f3f7] p-1.5 dark:bg-[#322a5a]";
const idle = "text-[#7d7994] dark:text-[#a9a3c4]";
const primary =
    "flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#ee5b8c] px-5 py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgba(238,91,140,0.3)] disabled:opacity-50 disabled:shadow-none";

const themes = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Twilight", icon: Moon },
    { value: "system", label: "Auto", icon: Monitor },
] as const;
const today = () =>
    new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 10);

// Keep the keys in step with NutritionCalculator::STYLES. The first one is the default.
const goals: Record<
    string,
    { label: string; question: string; styles: string[][] }
> = {
    maintain: {
        label: "Maintain",
        question: "What do you want while keeping your weight?",
        styles: [
            ["steady", "Stay as I am", "Eat what you burn."],
            [
                "recomp",
                "Recomposition",
                "Build muscle and lose some fat. Needs strength training.",
            ],
            [
                "performance",
                "Performance",
                "Fuel hard training or a sport, with more protein.",
            ],
        ],
    },
    lose: {
        label: "Lose weight",
        question: "How fast do you want to lose?",
        styles: [
            [
                "moderate",
                "Steady",
                "About 0.5% of body weight a week. Good for most.",
            ],
            [
                "gradual",
                "Gentle",
                "About 0.25% a week. Easiest to keep up and protects muscle.",
            ],
            [
                "fast",
                "Fast",
                "Up to 0.75% a week. Harder, and only for BMI 25 or more.",
            ],
        ],
    },
    gain: {
        label: "Gain weight",
        question: "What kind of gain do you want?",
        styles: [
            ["lean", "Lean bulk", "Slow gain, mostly muscle, little fat."],
            ["bulk", "Bulking", "Faster gain and strength, with more fat."],
            [
                "healthy",
                "Healthy gain",
                "Put on weight without a muscle-building focus.",
            ],
        ],
    },
};

export default function NutritionSettings({
    target,
    profile,
}: {
    target: number | null;
    profile: Profile;
}) {
    const { user } = usePage().props.auth;
    const { appearance, updateAppearance } = useAppearance();
    const form = useForm({
        name: user.name,
        sex: profile.sex ?? "female",
        age: String(profile.age ?? ""),
        height: String(profile.height ?? ""),
        weight: String(profile.weight ?? ""),
        goal: profile.goal ?? "maintain",
        goal_style:
            profile.goal_style ??
            goals[profile.goal ?? "maintain"].styles[0][0],
        experience: profile.experience ?? "beginner",
        diet: profile.diet ?? "balanced",
        meals: String(profile.meals ?? 3),
        body_fat: String(profile.body_fat ?? ""),
        plant_based: profile.plant_based ?? false,
        goal_weight: String(profile.goal_weight ?? ""),
        routine: profile.routine ?? "sitting",
        exercise: profile.exercise ?? "none",
        days: String(profile.days ?? ""),
        minutes: String(profile.minutes ?? ""),
        special: false,
        auto: profile.auto ?? !target,
        kcal: String(target ?? ""),
        protein: String(profile.protein ?? ""),
        carbs: String(profile.carbs ?? ""),
        fat: String(profile.fat ?? ""),
    });
    const log = useForm({ kg: "", date: today() });
    const unsaved = useUnsavedWarning(form.isDirty);
    const removal = useForm({});
    // Date of the weight entry waiting for a delete confirmation
    const [removing, setRemoving] = useState<string | null>(null);

    // Errors show beside the button that was pressed
    const [pressed, setPressed] = useState<"calculate" | "save">("calculate");

    const save = (
        auto: boolean,
        message = "Changes saved",
        onSuccess?: () => void,
    ) => {
        // An empty exercise box means none
        form.transform((data) => ({
            ...data,
            days: data.days || "0",
            minutes: data.minutes || "0",
            auto,
        }));
        form.put("/settings/body", {
            preserveScroll: true,
            preserveState: "errors",
            onSuccess: () => {
                toast.success(message);
                onSuccess?.();
            },
            onError: (errors) => {
                toast.error("Couldn't save your changes", {
                    description: Object.values(errors)[0],
                });
                unsaved.stay(); // close the dialog so the errors are visible
            },
        });
    };

    const saveAndLeave = () => {
        const visit = unsaved.pending;
        if (visit) {
            save(form.data.auto, "Changes saved", () => unsaved.leave(visit));
        }
    };

    const addWeight = (e: FormEvent) => {
        e.preventDefault();
        log.post("/settings/body/weight", {
            preserveScroll: true,
            preserveState: "errors",
            onSuccess: () => toast.success("Weight logged"),
            onError: (errors) =>
                toast.error("Couldn't log your weight", {
                    description: Object.values(errors)[0],
                }),
        });
    };

    const deleteWeight = () => {
        removal.delete(`/settings/body/weight/${removing}`, {
            preserveScroll: true,
            preserveState: "errors",
            onSuccess: () => toast.success("Weight entry deleted"),
            onError: () => toast.error("Couldn't delete that entry"),
            onFinish: () => setRemoving(null),
        });
    };

    type Key =
        | "name"
        | "age"
        | "height"
        | "weight"
        | "goal_weight"
        | "body_fat"
        | "days"
        | "minutes"
        | "kcal"
        | "protein"
        | "carbs"
        | "fat";

    // Examples shown inside empty boxes
    const examples: Record<Key, string> = {
        name: "e.g. Juan Dela Cruz",
        age: "e.g. 25 (18 to 90)",
        height: "e.g. 165",
        weight: "e.g. 60",
        goal_weight: "e.g. 55, or leave blank",
        body_fat: "e.g. 20, or leave blank",
        days: "e.g. 3 (0 if none)",
        minutes: "e.g. 45 (0 if none)",
        kcal: "e.g. 2000",
        protein: "e.g. 100",
        carbs: "e.g. 250",
        fat: "e.g. 60",
    };

    const input = (
        key: Key,
        label: string,
        type = "number",
        tone = "",
    ) => (
        <label className="flex min-w-0 flex-col justify-end">
            <span className={`${labelText} ${tone}`}>{label}</span>
            <input
                type={type}
                inputMode={type === "number" ? "decimal" : undefined}
                step="any"
                value={form.data[key]}
                placeholder={examples[key]}
                onChange={(e) => {
                    const custom = ["kcal", "protein", "carbs", "fat"].includes(
                        key,
                    );
                    form.setData((data) => ({
                        ...data,
                        [key]: e.target.value,
                        auto: custom ? false : data.auto,
                    }));
                }}
                className={field}
            />
        </label>
    );

    const select = (
        key: "sex" | "routine" | "exercise" | "experience" | "diet" | "meals",
        label: string,
        options: string[][],
    ) => (
        <label className="flex min-w-0 flex-col justify-end">
            <span className={labelText}>{label}</span>
            <select
                value={form.data[key]}
                onChange={(e) => form.setData(key, e.target.value)}
                className={field}
            >
                {options.map(([value, text]) => (
                    <option key={value} value={value}>
                        {text}
                    </option>
                ))}
            </select>
        </label>
    );

    const p = Number(form.data.protein) * 4;
    const c = Number(form.data.carbs) * 4;
    const f = Number(form.data.fat) * 9;
    const share = (value: number) =>
        Math.round((value / (p + c + f || 1)) * 100);
    const weights = profile.weights ?? [];
    const toGo =
        profile.goal_weight && profile.weight
            ? Math.abs(profile.weight - profile.goal_weight)
            : null;
    const result = profile.result;
    const weekly = result?.weekly_kg ?? 0;
    // Only estimate a date when the plan moves towards the goal weight
    const weeks =
        toGo !== null &&
        toGo >= 0.5 &&
        Math.abs(weekly) >= 0.05 &&
        Math.sign(weekly) ===
            Math.sign(Number(profile.goal_weight) - Number(profile.weight))
            ? Math.ceil(toGo / Math.abs(weekly))
            : null;

    const errors = Object.values(form.errors).map((error) => (
        <p
            key={error}
            role="alert"
            className="text-sm text-red-700 dark:text-red-300"
        >
            {error}
        </p>
    ));
    const unsavedNotice = form.isDirty && (
        <p className="text-sm font-semibold text-amber-700 dark:text-amber-300">
            You have unsaved changes.
        </p>
    );

    return (
        <>
            <Head title="Settings" />
            <div className="@container flex-1 bg-[#f5f3f7] p-4 text-[#1f1a3d] md:p-8 dark:bg-[#1c1736] dark:text-[#f6f4ff]">
                <div
                    className={`mx-auto max-w-5xl space-y-5 ${form.isDirty ? "max-md:pb-32" : ""}`}
                >
                    <MobileHeader />

                    <header className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-[10px] font-extrabold tracking-[0.2em] text-[#ee5b8c]">
                                PREFERENCES
                            </p>
                            <h1 className="text-[26px] leading-tight font-extrabold tracking-tight">
                                Settings &amp; goals
                            </h1>
                            <p className={muted}>
                                Personalize your profile, nutrition targets, and
                                theme.
                            </p>
                        </div>
                    </header>

                    <div className="flex flex-col gap-5 @3xl:grid @3xl:grid-cols-2">
                        {/* Left column. On phones both columns dissolve into one list */}
                        <div className="contents @3xl:flex @3xl:min-w-0 @3xl:flex-col @3xl:gap-5">
                            <section className={card}>
                                <div>
                                    <h2 className="font-bold">Appearance</h2>
                                    <p className={muted}>
                                        Choose your preferred look
                                    </p>
                                </div>
                                <div className={track}>
                                    {themes.map((t) => (
                                        <button
                                            key={t.value}
                                            type="button"
                                            aria-pressed={
                                                appearance === t.value
                                            }
                                            onClick={() =>
                                                updateAppearance(t.value)
                                            }
                                            className={`flex min-h-10 items-center justify-center gap-1.5 rounded-full text-xs font-bold ${appearance === t.value ? "bg-white text-[#ee5b8c] shadow-sm dark:bg-[#1c1736]" : idle}`}
                                        >
                                            <t.icon className="size-3.5" />
                                            {t.label}
                                        </button>
                                    ))}
                                </div>
                            </section>

                            <section className={card}>
                                <div className="flex items-center gap-3">
                                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#fde6ef] text-[#ee5b8c] dark:bg-[#3a2d62]">
                                        <UserRound className="size-4" />
                                    </span>
                                    <div>
                                        <h2 className="font-bold">
                                            Profile details
                                        </h2>
                                        <p className={muted}>
                                            Used to estimate your daily energy
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-end gap-3">
                                    {user.avatar && (
                                        <img
                                            src={user.avatar}
                                            alt=""
                                            referrerPolicy="no-referrer"
                                            className="size-14 shrink-0 rounded-full object-cover"
                                        />
                                    )}
                                    <div className="min-w-0 flex-1">
                                        {input("name", "Full name", "text")}
                                    </div>
                                </div>
                                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                                    <div className="col-span-3">
                                        {select(
                                            "sex",
                                            "Sex used in the formula",
                                            [
                                                ["female", "Female"],
                                                ["male", "Male"],
                                            ],
                                        )}
                                    </div>
                                    {input("age", "Age")}
                                    {input("height", "Height (cm)")}
                                    {input("weight", "Weight (kg)")}
                                </div>
                            </section>

                            <form onSubmit={addWeight} className={card}>
                                <h2 className="font-bold">Weight progress</h2>
                                {toGo !== null && (
                                    <p className="text-sm">
                                        {toGo < 0.5
                                            ? "You are at your goal weight."
                                            : `${toGo.toFixed(1)} kg from your goal of ${profile.goal_weight} kg.`}
                                    </p>
                                )}
                                <div className="flex items-center gap-2">
                                    <input
                                        type="number"
                                        inputMode="decimal"
                                        step="0.1"
                                        required
                                        aria-label="Today's weight in kg"
                                        placeholder="Today's weight (kg)"
                                        value={log.data.kg}
                                        onChange={(e) =>
                                            log.setData("kg", e.target.value)
                                        }
                                        className={`${field} !mt-0 flex-1`}
                                    />
                                    <button
                                        disabled={log.processing}
                                        className="h-11 shrink-0 rounded-full bg-[#f3e4fb] px-6 text-sm font-bold text-[#1f1a3d] disabled:opacity-50"
                                    >
                                        Log
                                    </button>
                                </div>
                                {log.errors.kg && (
                                    <p
                                        role="alert"
                                        className="text-sm text-red-700 dark:text-red-300"
                                    >
                                        {log.errors.kg}
                                    </p>
                                )}
                                {weights
                                    .slice(-7)
                                    .reverse()
                                    .map((w) => (
                                        <p
                                            key={w.date}
                                            className="flex items-center gap-3 border-b border-[#ece9f1] pb-2 text-sm last:border-b-0 last:pb-0 dark:border-[#383060]"
                                        >
                                            <span>
                                                {new Date(
                                                    `${w.date}T00:00:00`,
                                                ).toLocaleDateString("en-US", {
                                                    month: "short",
                                                    day: "numeric",
                                                })}
                                            </span>
                                            <span className="ml-auto font-semibold">
                                                {w.kg} kg
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setRemoving(w.date)
                                                }
                                                aria-label={`Delete weight for ${w.date}`}
                                                className="grid size-10 shrink-0 place-items-center rounded-full text-[#7d7994] hover:bg-[#fde6ef] hover:text-[#ee5b8c] dark:text-[#a9a3c4] dark:hover:bg-[#3a2d62]"
                                            >
                                                <Trash2 className="size-4" />
                                            </button>
                                        </p>
                                    ))}
                                {!weights.length && (
                                    <p className={muted}>
                                        No weight logged yet.
                                    </p>
                                )}
                            </form>

                            {/* These override the old styles inside both components */}
                            <div className="order-last [&>*]:!rounded-[28px] [&>*]:!border-0 [&>*]:!bg-white [&>*]:!p-5 [&>*]:!shadow-[0_10px_30px_rgba(60,40,90,0.06)] sm:[&>*]:!p-6 @3xl:order-none dark:[&>*]:!bg-[#262047] [&_button]:!min-h-11 [&_button]:!rounded-full [&_button]:!bg-[#f3e4fb] [&_button]:!text-[#1f1a3d] [&_input]:!rounded-2xl [&_input]:!border-transparent [&_input]:!bg-[#f5f3f7] dark:[&_input]:!bg-[#322a5a] dark:[&_input]:!text-[#f6f4ff]">
                                <AccountEmail />
                            </div>
                            <div
                                className={`${card} order-last @3xl:order-none @3xl:flex-1 [&_button]:!rounded-full`}
                            >
                                <DeleteUser />
                            </div>
                        </div>

                        {/* Right column */}
                        <div className="contents @3xl:flex @3xl:min-w-0 @3xl:flex-col @3xl:gap-5">
                            <section className={card}>
                                <div>
                                    <h2 className="font-bold">
                                        Goal &amp; activity
                                    </h2>
                                    <p className={muted}>
                                        What you want and how much you move
                                    </p>
                                </div>
                                <div className={track}>
                                    {Object.entries(goals).map(
                                        ([value, goal]) => (
                                            <button
                                                key={value}
                                                type="button"
                                                aria-pressed={
                                                    form.data.goal === value
                                                }
                                                onClick={() =>
                                                    value !== form.data.goal &&
                                                    form.setData((data) => ({
                                                        ...data,
                                                        goal: value,
                                                        goal_style:
                                                            goal.styles[0][0],
                                                    }))
                                                }
                                                className={`min-h-10 rounded-full px-1 text-xs leading-tight font-bold ${form.data.goal === value ? "bg-[#ffb183] text-[#1f1a3d]" : idle}`}
                                            >
                                                {goal.label}
                                            </button>
                                        ),
                                    )}
                                </div>
                                <fieldset>
                                    <legend className={`${labelText} mb-2`}>
                                        {goals[form.data.goal].question}
                                    </legend>
                                    <div className="grid gap-2 @md:grid-cols-3">
                                        {goals[form.data.goal].styles.map(
                                            ([value, title, text]) => (
                                                <button
                                                    key={value}
                                                    type="button"
                                                    aria-pressed={
                                                        form.data.goal_style ===
                                                        value
                                                    }
                                                    onClick={() =>
                                                        form.setData(
                                                            "goal_style",
                                                            value,
                                                        )
                                                    }
                                                    className={`rounded-2xl border-2 p-3 text-left ${form.data.goal_style === value ? "border-[#ee5b8c] bg-[#fde6ef] dark:bg-[#3a2d62]" : "border-transparent bg-[#f5f3f7] dark:bg-[#322a5a]"}`}
                                                >
                                                    <span className="block text-sm font-bold">
                                                        {title}
                                                    </span>
                                                    <span
                                                        className={`block ${muted}`}
                                                    >
                                                        {text}
                                                    </span>
                                                </button>
                                            ),
                                        )}
                                    </div>
                                </fieldset>
                                <div className="grid gap-3 @sm:grid-cols-2">
                                    {select(
                                        "routine",
                                        "Usual day, not counting workouts",
                                        [
                                            ["sitting", "Mostly sitting"],
                                            [
                                                "standing",
                                                "Often standing or walking",
                                            ],
                                            ["physical", "Heavy physical work"],
                                        ],
                                    )}
                                    {select("exercise", "Main exercise", [
                                        ["none", "No regular exercise"],
                                        ["light", "Light activity"],
                                        ["strength", "Strength training"],
                                        ["cardio", "Cardio"],
                                        ["mixed", "Strength and cardio"],
                                        ["intense", "Intense training"],
                                    ])}
                                    {input("days", "Exercise days per week")}
                                    {input(
                                        "minutes",
                                        "Active minutes per session",
                                    )}
                                    {input(
                                        "goal_weight",
                                        "Goal weight (kg), optional",
                                    )}
                                    {input("body_fat", "Body fat %, optional")}
                                    {form.data.goal === "gain" && (
                                        <div className="col-span-full">
                                            {select(
                                            "experience",
                                            "How long have you been lifting weights?",
                                            [
                                                [
                                                    "beginner",
                                                    "Just starting, or under 1 year",
                                                ],
                                                [
                                                    "intermediate",
                                                    "1 to 3 years",
                                                ],
                                                [
                                                    "advanced",
                                                    "More than 3 years",
                                                ],
                                            ],
                                        )}
                                        </div>
                                    )}
                                    {select("diet", "Food preference", [
                                        ["balanced", "Balanced"],
                                        [
                                            "high_carb",
                                            "More carbs (rice, bread)",
                                        ],
                                        ["low_carb", "Fewer carbs, more fat"],
                                    ])}
                                    {select(
                                        "meals",
                                        "Meals per day",
                                        ["2", "3", "4", "5", "6"].map((n) => [
                                            n,
                                            n,
                                        ]),
                                    )}
                                </div>
                                <label className="flex items-start gap-3 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={form.data.plant_based}
                                        onChange={(e) =>
                                            form.setData(
                                                "plant_based",
                                                e.target.checked,
                                            )
                                        }
                                        className="mt-0.5 size-4 shrink-0 accent-[#ee5b8c]"
                                    />
                                    I eat mostly plant-based
                                </label>
                                <label className="flex items-start gap-3 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={form.data.special}
                                        onChange={(e) =>
                                            form.setData(
                                                "special",
                                                e.target.checked,
                                            )
                                        }
                                        className="mt-0.5 size-4 shrink-0 accent-[#ee5b8c]"
                                    />
                                    I am pregnant, breastfeeding, or have a
                                    medical condition or eating disorder
                                </label>
                                {pressed === "calculate" && errors}
                                <button
                                    type="button"
                                    disabled={form.processing}
                                    onClick={() => {
                                        setPressed("calculate");
                                        save(true, "Target calculated and saved", () =>
                                            document
                                                .getElementById("targets")
                                                ?.scrollIntoView({
                                                    behavior: "smooth",
                                                }),
                                        );
                                    }}
                                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#f3e4fb] px-4 py-3 text-sm font-bold text-[#1f1a3d] disabled:opacity-50"
                                >
                                    <Calculator className="size-4 shrink-0" />
                                    Calculate my target and save
                                </button>
                            </section>

                            <section
                                id="targets"
                                className={`${card} max-md:scroll-mt-24 @3xl:flex-1`}
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <h2 className="font-bold">
                                            Daily targets
                                        </h2>
                                        <p className={muted}>
                                            Macro split: {share(p)}% P ·{" "}
                                            {share(c)}% C · {share(f)}% F
                                        </p>
                                    </div>
                                    <span className="font-extrabold text-[#ee5b8c]">
                                        {target
                                            ? `${target.toLocaleString()} kcal`
                                            : "Not set"}
                                    </span>
                                </div>
                                <div className="flex h-2 overflow-hidden rounded-full bg-[#f0edf4] dark:bg-[#322a5a]">
                                    <div
                                        className="bg-[#a98bd6]"
                                        style={{ width: `${share(p)}%` }}
                                    />
                                    <div
                                        className="bg-[#ff9f4d]"
                                        style={{ width: `${share(c)}%` }}
                                    />
                                    <div
                                        className="bg-[#ee5b8c]"
                                        style={{ width: `${share(f)}%` }}
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3 @sm:grid-cols-4">
                                    {input("kcal", "Calories")}
                                    {input(
                                        "protein",
                                        "Protein (g)",
                                        "number",
                                        "!text-[#8c6cc4] dark:!text-[#c3a9ee]",
                                    )}
                                    {input(
                                        "carbs",
                                        "Carbs (g)",
                                        "number",
                                        "!text-[#d9731f] dark:!text-[#ffb183]",
                                    )}
                                    {input(
                                        "fat",
                                        "Fat (g)",
                                        "number",
                                        "!text-[#d63d70] dark:!text-[#ff8fb3]",
                                    )}
                                </div>
                                <p className={muted}>
                                    Want your own numbers? Type them above, then
                                    press Save changes.
                                </p>
                                {Number(form.data.protein) > 0 && (
                                    <p className="text-sm">
                                        About{" "}
                                        {Math.round(
                                            Number(form.data.protein) /
                                                Number(form.data.meals),
                                        )}{" "}
                                        g of protein in each of your{" "}
                                        {form.data.meals} meals.
                                        {result?.fiber &&
                                            ` Aim for about ${result.fiber} g of fiber a day.`}
                                    </p>
                                )}
                                {result && (
                                    <p className={muted}>
                                        Estimated calories to keep your weight:{" "}
                                        {result.maintain.toLocaleString()}.
                                        {Math.abs(weekly) >= 0.05 &&
                                            ` Expected change: about ${Math.abs(weekly)} kg ${weekly < 0 ? "lost" : "gained"} a week.`}
                                        {weeks !== null &&
                                            ` Around ${weeks} weeks to your goal weight.`}{" "}
                                        This is an estimate, not medical advice.
                                    </p>
                                )}
                            </section>

                            <div className="space-y-2">
                                {pressed === "save" && errors}
                                {unsavedNotice}
                                <button
                                    type="button"
                                    disabled={form.processing || !form.isDirty}
                                    onClick={() => {
                                        setPressed("save");
                                        save(form.data.auto);
                                    }}
                                    className={primary}
                                >
                                    <Save className="size-4" />
                                    Save changes
                                </button>
                            </div>

                            <Link
                                href={logout()}
                                as="button"
                                className="order-last flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-bold shadow-sm @3xl:order-none dark:bg-[#262047]"
                            >
                                <LogOut className="size-4" />
                                Sign out
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Phones: Save stays within thumb reach while there are edits */}
                {form.isDirty && (
                    <div className="fixed inset-x-3 bottom-3 z-20 space-y-2 rounded-[28px] bg-white p-3 shadow-[0_10px_30px_rgba(60,40,90,0.25)] md:hidden dark:bg-[#262047]">
                        {pressed === "save" && errors}
                        {unsavedNotice}
                        <button
                            type="button"
                            disabled={form.processing}
                            onClick={() => {
                                setPressed("save");
                                save(form.data.auto);
                            }}
                            className={primary}
                        >
                            <Save className="size-4" />
                            Save changes
                        </button>
                    </div>
                )}
            </div>

            <Dialog
                open={!!removing}
                onOpenChange={(open) => !open && setRemoving(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Delete this weight entry?</DialogTitle>
                        <DialogDescription>
                            The entry for {removing} will be removed. This
                            cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button
                            variant="ghost"
                            onClick={() => setRemoving(null)}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={deleteWeight}
                            disabled={removal.processing}
                        >
                            {removal.processing ? "Deleting…" : "Delete"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog
                open={!!unsaved.pending}
                onOpenChange={(open) => !open && unsaved.stay()}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Save your changes?</DialogTitle>
                        <DialogDescription>
                            You have unsaved changes. They will be lost if you
                            discard them.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button variant="ghost" onClick={unsaved.stay}>
                            Keep editing
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() =>
                                unsaved.pending &&
                                unsaved.leave(unsaved.pending)
                            }
                        >
                            Discard
                        </Button>
                        <Button
                            onClick={saveAndLeave}
                            disabled={form.processing}
                        >
                            {form.processing ? "Saving…" : "Save"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

NutritionSettings.layout = {
    breadcrumbs: [{ title: "Settings", href: "/settings/body" }],
};