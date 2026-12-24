import { Head, router, useForm, usePage } from "@inertiajs/react";
import { Check, ChevronLeft } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";

type Profile = Record<string, any>;

// iOS-style building blocks
const group =
    "divide-y divide-[#e5e5ea] overflow-hidden rounded-2xl bg-white dark:divide-[#38383a] dark:bg-[#1c1c1e]";
const primary =
    "h-13 w-full rounded-2xl bg-[#6557d6] text-base font-semibold text-white transition active:scale-[0.98] focus-visible:ring-4 focus-visible:ring-[#6557d6]/30 focus-visible:outline-none disabled:opacity-35";
const muted = "text-[#6c6c70] dark:text-[#98989f]";

const steps = [
    ["About you", "These help estimate the energy your body uses."],
    ["Your goal", "What would you like your meals to do for you?"],
    ["How you move", "Think of a normal week, not your best one."],
    ["How you eat", "This shapes your protein, carbs and fat."],
];

// Keep in step with NutritionCalculator::STYLES. The first one is the default.
const styles: Record<string, string[][]> = {
    maintain: [
        ["steady", "Stay as I am", "Eat what you burn."],
        [
            "recomp",
            "Recomposition",
            "Build muscle, lose some fat. Needs strength training.",
        ],
        ["performance", "Performance", "Fuel hard training or a sport."],
    ],
    lose: [
        ["moderate", "Steady", "About 0.5% of body weight a week."],
        ["gradual", "Gentle", "About 0.25% a week. Easiest to keep up."],
        ["fast", "Fast", "Up to 0.75% a week. Only for BMI 25 or more."],
    ],
    gain: [
        ["lean", "Lean bulk", "Slow gain, mostly muscle."],
        ["bulk", "Bulking", "Faster gain, with more fat."],
        ["healthy", "Healthy gain", "Gain weight without a muscle focus."],
    ],
};

// Which step holds each field, so server errors open the right one
const stepOf: Record<string, number> = {
    name: 0,
    sex: 0,
    age: 0,
    height: 0,
    weight: 0,
    special: 0,
    goal: 1,
    goal_style: 1,
    goal_weight: 1,
    experience: 1,
    routine: 2,
    exercise: 2,
    days: 2,
    minutes: 2,
    diet: 3,
    meals: 3,
    body_fat: 3,
    plant_based: 3,
};

export default function Onboarding({
    target,
    profile,
}: {
    target: number | null;
    profile: Profile;
}) {
    const { user } = usePage().props.auth;
    const form = useForm({
        name: user.name as string,
        sex: (profile.sex ?? "") as string,
        age: String(profile.age ?? ""),
        height: String(profile.height ?? ""),
        weight: String(profile.weight ?? ""),
        goal: (profile.goal ?? "") as string,
        goal_style: (profile.goal_style ?? "") as string,
        goal_weight: String(profile.goal_weight ?? ""),
        experience: (profile.experience ?? "beginner") as string,
        routine: (profile.routine ?? "") as string,
        exercise: (profile.exercise ?? "") as string,
        days: String(profile.days ?? ""),
        minutes: String(profile.minutes ?? ""),
        diet: (profile.diet ?? "balanced") as string,
        meals: String(profile.meals ?? 3),
        body_fat: String(profile.body_fat ?? ""),
        plant_based: Boolean(profile.plant_based),
        special: false,
        auto: true,
    });
    const d = form.data;
    const [step, setStep] = useState(0);
    const [done, setDone] = useState(false);

    const bmi = (kg: string) => Number(kg) / (Number(d.height) / 100) ** 2;
    const within = (v: string, min: number, max: number) =>
        v !== "" && Number(v) >= min && Number(v) <= max;
    const locked = (goal: string, style?: string) =>
        (goal === "lose" && bmi(d.weight) < 18.5) ||
        (style === "fast" && bmi(d.weight) < 25);

    const goalWeightProblem = !d.goal_weight
        ? ""
        : !within(d.goal_weight, 30, 300) || bmi(d.goal_weight) < 18.5
          ? "Enter a goal weight in the healthy range for your height."
          : d.goal === "lose" && Number(d.goal_weight) >= Number(d.weight)
            ? "For weight loss, this should be below your current weight."
            : d.goal === "gain" && Number(d.goal_weight) <= Number(d.weight)
              ? "For weight gain, this should be above your current weight."
              : "";

    const ready = [
        !!d.name.trim() &&
            !!d.sex &&
            !d.special &&
            within(d.age, 18, 90) &&
            Number.isInteger(Number(d.age)) &&
            within(d.height, 120, 230) &&
            within(d.weight, 30, 300),
        !!d.goal &&
            !!d.goal_style &&
            !locked(d.goal, d.goal_style) &&
            !goalWeightProblem,
        !!d.routine &&
            !!d.exercise &&
            (d.exercise === "none" ||
                (within(d.days, 1, 7) &&
                    within(d.minutes, 1, 180) &&
                    Number.isInteger(Number(d.days)) &&
                    Number.isInteger(Number(d.minutes)))),
        d.body_fat === "" || within(d.body_fat, 5, 60),
    ][step];

    const next = (e: FormEvent) => {
        e.preventDefault();
        if (!ready || form.processing) return;
        if (step < steps.length - 1) return setStep(step + 1);

        form.transform((data) =>
            data.exercise === "none"
                ? { ...data, days: "0", minutes: "0" }
                : data,
        );
        form.put("/settings/body", {
            onSuccess: () => setDone(true),
            onError: (errors) => setStep(stepOf[Object.keys(errors)[0]] ?? 0),
        });
    };

    const input = (
        key:
            | "name"
            | "age"
            | "height"
            | "weight"
            | "goal_weight"
            | "days"
            | "minutes"
            | "body_fat",
        label: string,
        placeholder: string,
        type = "number",
    ) => (
        <label className="flex min-h-13 items-center justify-between gap-4 px-4">
            <span className="shrink-0 text-base">{label}</span>
            <input
                type={type}
                step="any"
                inputMode={type === "number" ? "decimal" : "text"}
                placeholder={placeholder}
                value={d[key]}
                onChange={(e) => form.setData(key, e.target.value)}
                className="h-13 w-full min-w-0 bg-transparent text-right text-base placeholder:text-[#aeaeb2] focus:outline-none"
            />
        </label>
    );

    const choices = (
        label: string,
        value: string,
        options: string[][],
        pick: (v: string) => void,
        disabled: (v: string) => boolean = () => false,
        segmented = false,
    ) => (
        <fieldset>
            <legend className={`mb-2 px-4 text-sm ${muted}`}>{label}</legend>
            <div
                className={
                    segmented
                        ? "flex gap-1 rounded-xl bg-[#e3e3e8] p-1 dark:bg-[#1c1c1e]"
                        : group
                }
            >
                {options.map(([v, title, text]) => (
                    <button
                        key={v}
                        type="button"
                        aria-pressed={value === v}
                        disabled={disabled(v)}
                        onClick={() => pick(v)}
                        className={
                            segmented
                                ? `h-10 flex-1 rounded-lg text-sm font-semibold transition disabled:opacity-35 ${value === v ? "bg-white shadow-sm dark:bg-[#48484a]" : ""}`
                                : "flex min-h-13 w-full items-center justify-between gap-3 px-4 py-2.5 text-left focus-visible:bg-[#ece9fd] focus-visible:outline-none active:bg-[#e5e5ea] disabled:opacity-35 dark:focus-visible:bg-[#2c2c2e] dark:active:bg-[#2c2c2e]"
                        }
                    >
                        <span>
                            <span className="block">{title}</span>
                            {text && (
                                <span
                                    className={`block text-sm font-normal ${muted}`}
                                >
                                    {text}
                                </span>
                            )}
                        </span>
                        {!segmented && value === v && (
                            <Check
                                aria-hidden
                                className="size-5 shrink-0 text-[#6557d6] dark:text-[#b4a9ff]"
                            />
                        )}
                    </button>
                ))}
            </div>
        </fieldset>
    );

    const toggle = (key: "special" | "plant_based", label: string) => (
        <div className={group}>
            <label className="flex min-h-13 items-center justify-between gap-4 px-4 py-3">
                <span className="text-base">{label}</span>
                <input
                    type="checkbox"
                    role="switch"
                    checked={d[key]}
                    onChange={(e) => form.setData(key, e.target.checked)}
                    className="peer sr-only"
                />
                <span
                    aria-hidden
                    className="relative h-[31px] w-[51px] shrink-0 rounded-full bg-[#e9e9ea] transition-colors peer-checked:bg-[#34c759] peer-focus-visible:ring-4 peer-focus-visible:ring-[#6557d6]/30 after:absolute after:top-0.5 after:left-0.5 after:size-[27px] after:rounded-full after:bg-white after:shadow-md after:transition-transform peer-checked:after:translate-x-5 dark:bg-[#39393d]"
                />
            </label>
        </div>
    );

    const hint = (text: ReactNode) => (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
            {text}
        </p>
    );

    const screens = [
        <>
            <div className={group}>
                {input("name", "Name", "Full name", "text")}
            </div>
            {choices(
                "Sex used in the formula",
                d.sex,
                [
                    ["female", "Female"],
                    ["male", "Male"],
                ],
                (v) => form.setData("sex", v),
                undefined,
                true,
            )}
            <div className={group}>
                {input("age", "Age", "18 to 90")}
                {input("height", "Height (cm)", "e.g. 165")}
                {input("weight", "Weight (kg)", "e.g. 60")}
            </div>
            {d.age.length >= 2 &&
                !within(d.age, 18, 90) &&
                hint("This calculator is for adults aged 18 to 90.")}
            {toggle(
                "special",
                "I am pregnant, breastfeeding, or have a medical condition or eating disorder",
            )}
            {d.special &&
                hint(
                    "Please ask a doctor or dietitian for your target. You can skip this setup.",
                )}
        </>,
        <>
            {choices(
                "Main goal",
                d.goal,
                [
                    ["maintain", "Maintain"],
                    ["lose", "Lose weight"],
                    ["gain", "Gain weight"],
                ],
                (v) =>
                    v !== d.goal &&
                    form.setData((data) => ({
                        ...data,
                        goal: v,
                        goal_style: styles[v][0][0],
                        goal_weight: "",
                    })),
                (v) => locked(v),
            )}
            {d.goal &&
                choices(
                    "Choose a style",
                    d.goal_style,
                    styles[d.goal],
                    (v) => form.setData("goal_style", v),
                    (v) => locked(d.goal, v),
                )}
            {(d.goal === "lose" || d.goal === "gain") && (
                <div className={group}>
                    {input("goal_weight", "Goal weight (kg)", "Optional")}
                </div>
            )}
            {goalWeightProblem && hint(goalWeightProblem)}
            {d.goal === "gain" &&
                choices(
                    "Time spent lifting weights",
                    d.experience,
                    [
                        ["beginner", "Under 1 year"],
                        ["intermediate", "1 to 3 years"],
                        ["advanced", "Over 3 years"],
                    ],
                    (v) => form.setData("experience", v),
                )}
        </>,
        <>
            {choices(
                "Usual day, not counting workouts",
                d.routine,
                [
                    ["sitting", "Mostly sitting"],
                    ["standing", "On my feet", "Often standing or walking"],
                    ["physical", "Heavy work", "Physical labor"],
                ],
                (v) => form.setData("routine", v),
            )}
            {choices(
                "Main exercise",
                d.exercise,
                [
                    ["none", "None"],
                    ["light", "Light activity"],
                    ["strength", "Strength"],
                    ["cardio", "Cardio"],
                    ["mixed", "Strength and cardio"],
                    ["intense", "Intense training"],
                ],
                (v) =>
                    form.setData((data) => ({
                        ...data,
                        exercise: v,
                        days: data.days === "0" ? "" : data.days,
                        minutes: data.minutes === "0" ? "" : data.minutes,
                    })),
            )}
            {d.exercise && d.exercise !== "none" && (
                <div className={group}>
                    {input("days", "Days per week", "1 to 7")}
                    {input("minutes", "Minutes per session", "1 to 180")}
                </div>
            )}
        </>,
        <>
            {choices(
                "Food preference",
                d.diet,
                [
                    ["balanced", "Balanced"],
                    ["high_carb", "More carbs", "Such as rice and bread"],
                    ["low_carb", "Fewer carbs", "More fat"],
                ],
                (v) => form.setData("diet", v),
            )}
            {choices(
                "Meals per day",
                d.meals,
                ["2", "3", "4", "5", "6"].map((n) => [n, n]),
                (v) => form.setData("meals", v),
                undefined,
                true,
            )}
            {toggle("plant_based", "I eat mostly plant-based")}
            <div className={group}>
                {input("body_fat", "Body fat %", "Optional")}
            </div>
        </>,
    ];

    // The result: macros as shares of the day's calories
    const p = (profile.protein ?? 0) * 4;
    const c = (profile.carbs ?? 0) * 4;
    const total = p + c + (profile.fat ?? 0) * 9 || 1;
    const a = (p / total) * 100;
    const b = a + (c / total) * 100;

    return (
        <>
            <Head title="Set up your plan" />
            <div className="fixed inset-0 z-40 overflow-y-auto bg-[#f2f2f7] font-sans text-[#1c1c1e] dark:bg-black dark:text-white">
                <div className="mx-auto flex min-h-full max-w-lg flex-col px-5 pt-6">
                    <div className="grid h-11 grid-cols-[1fr_auto_1fr] items-center">
                        <button
                            type="button"
                            onClick={() => setStep(step - 1)}
                            className={`flex items-center justify-self-start text-[#6557d6] dark:text-[#b4a9ff] ${step && !done ? "" : "invisible"}`}
                        >
                            <ChevronLeft
                                aria-hidden
                                className="-ml-1.5 size-6"
                            />{" "}
                            Back
                        </button>
                        <p className="text-sm font-extrabold tracking-[0.2em] text-[#ee5b8c]">
                            NOURISH
                        </p>
                        {!done && (
                            <button
                                type="button"
                                onClick={() => router.post("/onboarding/skip")}
                                className="justify-self-end text-[#6557d6] dark:text-[#b4a9ff]"
                            >
                                Skip
                            </button>
                        )}
                    </div>

                    {done ? (
                        <div className="my-auto space-y-8 py-8 text-center">
                            <h1 className="text-3xl font-extrabold tracking-tight">
                                Your daily plan is ready
                            </h1>
                            <div
                                className="mx-auto grid size-56 place-items-center rounded-full"
                                style={{
                                    background: `conic-gradient(#6557d6 0 ${a}%, #ff9f4d ${a}% ${b}%, #c58ae8 ${b}% 100%)`,
                                }}
                            >
                                <div className="grid size-48 place-content-center rounded-full bg-[#f2f2f7] dark:bg-black">
                                    <span className="text-4xl font-extrabold">
                                        {target?.toLocaleString()}
                                    </span>
                                    <span className={`text-sm ${muted}`}>
                                        kcal a day
                                    </span>
                                </div>
                            </div>
                            <dl className="grid grid-cols-3">
                                {[
                                    [
                                        "Protein",
                                        profile.protein,
                                        "bg-[#6557d6]",
                                    ],
                                    ["Carbs", profile.carbs, "bg-[#ff9f4d]"],
                                    ["Fat", profile.fat, "bg-[#c58ae8]"],
                                ].map(([name, grams, dot]) => (
                                    <div key={name}>
                                        <dt
                                            className={`flex items-center justify-center gap-2 text-sm ${muted}`}
                                        >
                                            <span
                                                className={`size-2 rounded-full ${dot}`}
                                            />
                                            {name}
                                        </dt>
                                        <dd className="mt-1 text-2xl font-extrabold">
                                            {grams} g
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                            <p className={`text-sm ${muted}`}>
                                This is an estimate, not medical advice. You can
                                change it anytime in Settings.
                            </p>
                            <button
                                type="button"
                                className={`${primary}`}
                                onClick={() => router.visit("/dashboard")}
                            >
                                Go to dashboard
                            </button>
                        </div>
                    ) : (
                        <form
                            onSubmit={next}
                            noValidate
                            className="flex flex-1 flex-col gap-6 pt-3"
                        >
                            <div
                                role="progressbar"
                                aria-label="Setup progress"
                                aria-valuemin={1}
                                aria-valuemax={steps.length}
                                aria-valuenow={step + 1}
                                className="h-1 rounded-full bg-[#e5e5ea] dark:bg-[#38383a]"
                            >
                                <div
                                    className="h-full rounded-full bg-[#6557d6] transition-all duration-300"
                                    style={{
                                        width: `${((step + 1) / steps.length) * 100}%`,
                                    }}
                                />
                            </div>
                            <div>
                                <p className={`text-sm ${muted}`}>
                                    Step {step + 1} of {steps.length}
                                </p>
                                <h1 className="mt-1 text-[34px] leading-tight font-bold tracking-tight">
                                    {steps[step][0]}
                                </h1>
                                <p className={`mt-1 ${muted}`}>
                                    {steps[step][1]}
                                </p>
                            </div>
                            <div className="space-y-6">{screens[step]}</div>
                            {Object.values(form.errors).map((e) => (
                                <div key={e}>{hint(e)}</div>
                            ))}
                            <div className="sticky bottom-0 mt-auto bg-[#f2f2f7]/85 pt-3 pb-[calc(env(safe-area-inset-bottom)+1rem)] backdrop-blur-xl dark:bg-black/80">
                                <button
                                    disabled={!ready || form.processing}
                                    className={primary}
                                >
                                    {step < steps.length - 1
                                        ? "Continue"
                                        : form.processing
                                          ? "Saving…"
                                          : "Create my plan"}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </>
    );
}
