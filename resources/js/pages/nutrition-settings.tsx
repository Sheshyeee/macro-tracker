import { Head, Link, useForm, usePage } from "@inertiajs/react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { useUnsavedWarning } from "@/hooks/use-unsaved-warning";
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
    "space-y-4 rounded-2xl border border-[#eadfbd] bg-white p-5 shadow-sm";
const field =
    "mt-1 w-full rounded-xl border border-[#eadfbd] bg-[#f5ecd3] px-3 py-2 font-normal";
const button =
    "w-full rounded-xl bg-[#520066] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50";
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

    // Errors show beside the button that was pressed
    const [pressed, setPressed] = useState<"calculate" | "save">("calculate");

    const save = (auto: boolean, onSuccess?: () => void) => {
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
            onSuccess,
            onError: () => unsaved.stay(), // close the dialog so the errors are visible
        });
    };

    const saveAndLeave = () => {
        const visit = unsaved.pending;
        if (visit) save(form.data.auto, () => unsaved.leave(visit));
    };

    const addWeight = (e: FormEvent) => {
        e.preventDefault();
        log.post("/settings/body/weight", {
            preserveScroll: true,
            preserveState: "errors",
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

    const input = (key: Key, label: string, type = "number") => (
        <label className="block text-sm font-semibold">
            {label}
            <input
                type={type}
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
        <label className="block text-sm font-semibold">
            {label}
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
        <p key={error} role="alert" className="text-sm text-red-700">
            {error}
        </p>
    ));
    const unsavedNotice = form.isDirty && (
        <p className="text-sm font-semibold text-amber-700">
            You have unsaved changes.
        </p>
    );

    return (
        <>
            <Head title="Settings" />
            <div className="min-h-full bg-[#faf6ea] p-4 text-[#2a0044]">
                <div className="mx-auto max-w-3xl space-y-4">
                    <div className="flex items-center justify-between">
                        <h1 className="text-xl font-bold">Settings</h1>
                        <Link
                            href="/settings/profile"
                            className="text-sm underline"
                        >
                            Account and password
                        </Link>
                    </div>

                    <section className={card}>
                        <h2 className="font-bold">Profile information</h2>
                        <div className="flex items-center gap-3">
                            {user.avatar && (
                                <img
                                    src={user.avatar}
                                    alt=""
                                    referrerPolicy="no-referrer"
                                    className="size-14 rounded-full"
                                />
                            )}
                            <div className="flex-1">
                                {input("name", "Full name", "text")}
                            </div>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {select("sex", "Sex used in the formula", [
                                ["female", "Female"],
                                ["male", "Male"],
                            ])}
                            {input("age", "Age")}
                            {input("height", "Height in cm")}
                            {input("weight", "Weight in kg")}
                        </div>
                    </section>

                    <section className={card}>
                        <h2 className="font-bold">Goal and activity</h2>
                        <div className="grid grid-cols-3 gap-2">
                            {Object.entries(goals).map(([value, goal]) => (
                                <button
                                    key={value}
                                    type="button"
                                    aria-pressed={form.data.goal === value}
                                    onClick={() =>
                                        value !== form.data.goal &&
                                        form.setData((data) => ({
                                            ...data,
                                            goal: value,
                                            goal_style: goal.styles[0][0],
                                        }))
                                    }
                                    className={`rounded-xl px-2 py-2 text-sm font-semibold ${form.data.goal === value ? "bg-[#520066] text-white" : "bg-[#f5ecd3]"}`}
                                >
                                    {goal.label}
                                </button>
                            ))}
                        </div>
                        <fieldset>
                            <legend className="mb-2 text-sm font-semibold">
                                {goals[form.data.goal].question}
                            </legend>
                            <div className="grid gap-2 sm:grid-cols-3">
                                {goals[form.data.goal].styles.map(
                                    ([value, title, text]) => (
                                        <button
                                            key={value}
                                            type="button"
                                            aria-pressed={
                                                form.data.goal_style === value
                                            }
                                            onClick={() =>
                                                form.setData(
                                                    "goal_style",
                                                    value,
                                                )
                                            }
                                            className={`rounded-xl border-2 p-3 text-left ${form.data.goal_style === value ? "border-[#520066] bg-white" : "border-transparent bg-[#f5ecd3]"}`}
                                        >
                                            <span className="block text-sm font-bold">
                                                {title}
                                            </span>
                                            <span className="block text-xs">
                                                {text}
                                            </span>
                                        </button>
                                    ),
                                )}
                            </div>
                        </fieldset>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {select(
                                "routine",
                                "Usual day, not counting workouts",
                                [
                                    ["sitting", "Mostly sitting"],
                                    ["standing", "Often standing or walking"],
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
                            {input("minutes", "Active minutes per session")}
                            {input(
                                "goal_weight",
                                "Goal weight in kg, optional",
                            )}
                            {input("body_fat", "Body fat %, optional")}
                            {form.data.goal === "gain" &&
                                select(
                                    "experience",
                                    "How long have you been lifting weights?",
                                    [
                                        [
                                            "beginner",
                                            "Just starting, or under 1 year",
                                        ],
                                        ["intermediate", "1 to 3 years"],
                                        ["advanced", "More than 3 years"],
                                    ],
                                )}
                            {select("diet", "Food preference", [
                                ["balanced", "Balanced"],
                                [
                                    "high_carb",
                                    "More carbs, such as rice and bread",
                                ],
                                ["low_carb", "Fewer carbs, more fat"],
                            ])}
                            {select(
                                "meals",
                                "Meals per day",
                                ["2", "3", "4", "5", "6"].map((n) => [n, n]),
                            )}
                        </div>
                        <label className="flex gap-2 text-sm">
                            <input
                                type="checkbox"
                                checked={form.data.plant_based}
                                onChange={(e) =>
                                    form.setData(
                                        "plant_based",
                                        e.target.checked,
                                    )
                                }
                            />
                            I eat mostly plant-based
                        </label>
                        <label className="flex gap-2 text-sm">
                            <input
                                type="checkbox"
                                checked={form.data.special}
                                onChange={(e) =>
                                    form.setData("special", e.target.checked)
                                }
                            />
                            I am pregnant, breastfeeding, or have a medical
                            condition or eating disorder
                        </label>
                        {pressed === "calculate" && errors}
                        {unsavedNotice}
                        <button
                            type="button"
                            disabled={form.processing}
                            onClick={() => {
                                setPressed("calculate");
                                save(true, () =>
                                    document
                                        .getElementById("targets")
                                        ?.scrollIntoView({
                                            behavior: "smooth",
                                        }),
                                );
                            }}
                            className={button}
                        >
                            Calculate my target and save
                        </button>
                    </section>

                    <section id="targets" className={card}>
                        <div className="flex items-center justify-between">
                            <h2 className="font-bold">
                                Daily calorie and macro targets
                            </h2>
                            <span className="rounded-full bg-[#f5ecd3] px-3 py-1 text-sm font-bold">
                                {target
                                    ? `${target.toLocaleString()} kcal`
                                    : "Not set"}
                            </span>
                        </div>
                        <div className="flex justify-between text-xs font-semibold">
                            <span>Protein {share(p)}%</span>
                            <span>Carbs {share(c)}%</span>
                            <span>Fat {share(f)}%</span>
                        </div>
                        <div className="flex h-2 overflow-hidden rounded-full bg-[#f0e6cc]">
                            <div
                                className="bg-[#8e2f7a]"
                                style={{ width: `${share(p)}%` }}
                            />
                            <div
                                className="bg-[#c59a1f]"
                                style={{ width: `${share(c)}%` }}
                            />
                            <div
                                className="bg-[#6b3fa0]"
                                style={{ width: `${share(f)}%` }}
                            />
                        </div>
                        <p className="text-xs">
                            Want your own numbers? Type them below, then press
                            Save changes.
                        </p>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {input("kcal", "Calories")}
                            {input("protein", "Protein g")}
                            {input("carbs", "Carbs g")}
                            {input("fat", "Fat g")}
                        </div>
                        {Number(form.data.protein) > 0 && (
                            <p className="text-sm">
                                About{" "}
                                {Math.round(
                                    Number(form.data.protein) /
                                        Number(form.data.meals),
                                )}{" "}
                                g of protein in each of your {form.data.meals}{" "}
                                meals.
                                {result?.fiber &&
                                    ` Aim for about ${result.fiber} g of fiber a day.`}
                            </p>
                        )}
                        {result && (
                            <p className="text-xs">
                                Estimated calories to keep your weight:{" "}
                                {result.maintain.toLocaleString()}.
                                {Math.abs(weekly) >= 0.05 &&
                                    ` Expected change: about ${Math.abs(weekly)} kg ${weekly < 0 ? "lost" : "gained"} a week.`}
                                {weeks !== null &&
                                    ` Around ${weeks} weeks to your goal weight.`}{" "}
                                This is an estimate, not medical advice.
                            </p>
                        )}
                        {pressed === "save" && errors}
                        {unsavedNotice}
                        <button
                            type="button"
                            disabled={form.processing || !form.isDirty}
                            onClick={() => {
                                setPressed("save");
                                save(form.data.auto);
                            }}
                            className={button}
                        >
                            Save changes
                        </button>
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
                        <div className="flex gap-2">
                            <input
                                type="number"
                                step="0.1"
                                required
                                aria-label="Today's weight in kg"
                                placeholder="Today's weight in kg, e.g. 60.5"
                                value={log.data.kg}
                                onChange={(e) =>
                                    log.setData("kg", e.target.value)
                                }
                                className={field}
                            />
                            <button
                                disabled={log.processing}
                                className={`${button} !w-auto`}
                            >
                                Log
                            </button>
                        </div>
                        {log.errors.kg && (
                            <p role="alert" className="text-sm text-red-700">
                                {log.errors.kg}
                            </p>
                        )}
                        {weights
                            .slice(-7)
                            .reverse()
                            .map((w) => (
                                <p
                                    key={w.date}
                                    className="flex justify-between text-sm"
                                >
                                    <span>
                                        {new Date(
                                            `${w.date}T00:00:00`,
                                        ).toLocaleDateString("en-US", {
                                            month: "short",
                                            day: "numeric",
                                        })}
                                    </span>
                                    <span className="font-semibold">
                                        {w.kg} kg
                                    </span>
                                </p>
                            ))}
                        {!weights.length && (
                            <p className="text-sm">No weight logged yet.</p>
                        )}
                    </form>
                    <AccountEmail />
                    <DeleteUser />
                </div>
            </div>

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
