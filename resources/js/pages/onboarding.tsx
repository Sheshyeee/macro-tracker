import { Head, router, useForm, usePage } from "@inertiajs/react";
import { useState, type FormEvent, type ReactNode } from "react";

type Profile = Record<string, any>;

const field =
    "mt-1 w-full rounded-xl border border-[#eadfbd] bg-white px-4 py-3 text-base font-normal focus:border-[#520066] focus:outline-2 focus:outline-[#520066]";
const primary =
    "rounded-full bg-[#520066] px-8 py-3 text-sm font-semibold text-white disabled:opacity-40";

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
        ["recomp", "Recomposition", "Build muscle, lose some fat. Needs strength training."],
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
    name: 0, sex: 0, age: 0, height: 0, weight: 0, special: 0,
    goal: 1, goal_style: 1, goal_weight: 1, experience: 1,
    routine: 2, exercise: 2, days: 2, minutes: 2,
    diet: 3, meals: 3, body_fat: 3, plant_based: 3,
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
        !!d.name.trim() && !!d.sex && !d.special &&
            within(d.age, 18, 90) && Number.isInteger(Number(d.age)) &&
            within(d.height, 120, 230) && within(d.weight, 30, 300),
        !!d.goal && !!d.goal_style && !locked(d.goal, d.goal_style) && !goalWeightProblem,
        !!d.routine && !!d.exercise &&
            (d.exercise === "none" ||
                (within(d.days, 1, 7) && within(d.minutes, 1, 180) &&
                    Number.isInteger(Number(d.days)) && Number.isInteger(Number(d.minutes)))),
        d.body_fat === "" || within(d.body_fat, 5, 60),
    ][step];

    const next = (e: FormEvent) => {
        e.preventDefault();
        if (!ready || form.processing) return;
        if (step < steps.length - 1) return setStep(step + 1);

        form.transform((data) =>
            data.exercise === "none" ? { ...data, days: "0", minutes: "0" } : data,
        );
        form.put("/settings/body", {
            onSuccess: () => setDone(true),
            onError: (errors) => setStep(stepOf[Object.keys(errors)[0]] ?? 0),
        });
    };

    const skip = () => router.post("/onboarding/skip");

    const input = (
        key: "name" | "age" | "height" | "weight" | "goal_weight" | "days" | "minutes" | "body_fat",
        label: string,
        placeholder: string,
        type = "number",
    ) => (
        <label className="block text-sm font-semibold">
            {label}
            <input
                type={type}
                step="any"
                inputMode={type === "number" ? "decimal" : "text"}
                placeholder={placeholder}
                value={d[key]}
                onChange={(e) => form.setData(key, e.target.value)}
                className={field}
            />
        </label>
    );

    const choices = (
        label: string,
        value: string,
        options: string[][],
        pick: (v: string) => void,
        disabled: (v: string) => boolean = () => false,
    ) => (
        <fieldset>
            <legend className="mb-2 text-sm font-semibold">{label}</legend>
            <div className="grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
                {options.map(([v, title, text]) => (
                    <button
                        key={v}
                        type="button"
                        aria-pressed={value === v}
                        disabled={disabled(v)}
                        onClick={() => pick(v)}
                        className={`rounded-xl border-2 p-3 text-left disabled:opacity-40 ${value === v ? "border-[#520066] bg-[#f3e8f5]" : "border-[#eadfbd] bg-white"}`}
                    >
                        <span className="block text-sm font-bold">{title}</span>
                        {text && <span className="block text-xs">{text}</span>}
                    </button>
                ))}
            </div>
        </fieldset>
    );

    const hint = (text: ReactNode) => (
        <p role="alert" className="text-sm text-red-700">{text}</p>
    );

    const screens = [
        <>
            {input("name", "Full name", "e.g. Juan Dela Cruz", "text")}
            {choices("Sex used in the formula", d.sex, [["female", "Female"], ["male", "Male"]], (v) => form.setData("sex", v))}
            <div className="grid gap-3 sm:grid-cols-3">
                {input("age", "Age", "18 to 90")}
                {input("height", "Height (cm)", "e.g. 165")}
                {input("weight", "Weight (kg)", "e.g. 60")}
            </div>
            {d.age.length >= 2 && !within(d.age, 18, 90) && hint("This calculator is for adults aged 18 to 90.")}
            <label className="flex gap-3 text-sm">
                <input type="checkbox" checked={d.special} onChange={(e) => form.setData("special", e.target.checked)} />
                I am pregnant, breastfeeding, or have a medical condition or eating disorder
            </label>
            {d.special && hint("Please ask a doctor or dietitian for your target. You can skip this setup.")}
        </>,
        <>
            {choices(
                "Main goal",
                d.goal,
                [["maintain", "Maintain"], ["lose", "Lose weight"], ["gain", "Gain weight"]],
                (v) => v !== d.goal && form.setData((data) => ({ ...data, goal: v, goal_style: styles[v][0][0], goal_weight: "" })),
                (v) => locked(v),
            )}
            {d.goal && choices("Choose a style", d.goal_style, styles[d.goal], (v) => form.setData("goal_style", v), (v) => locked(d.goal, v))}
            {(d.goal === "lose" || d.goal === "gain") && input("goal_weight", "Goal weight in kg (optional)", "Leave blank if unsure")}
            {goalWeightProblem && hint(goalWeightProblem)}
            {d.goal === "gain" &&
                choices("Time spent lifting weights", d.experience, [["beginner", "Under 1 year"], ["intermediate", "1 to 3 years"], ["advanced", "Over 3 years"]], (v) => form.setData("experience", v))}
        </>,
        <>
            {choices("Usual day, not counting workouts", d.routine, [["sitting", "Mostly sitting"], ["standing", "On my feet", "Often standing or walking"], ["physical", "Heavy work", "Physical labor"]], (v) => form.setData("routine", v))}
            {choices(
                "Main exercise",
                d.exercise,
                [["none", "None"], ["light", "Light activity"], ["strength", "Strength"], ["cardio", "Cardio"], ["mixed", "Strength and cardio"], ["intense", "Intense training"]],
                (v) => form.setData((data) => ({
                    ...data,
                    exercise: v,
                    days: data.days === "0" ? "" : data.days,
                    minutes: data.minutes === "0" ? "" : data.minutes,
                })),
            )}
            {d.exercise && d.exercise !== "none" && (
                <div className="grid grid-cols-2 gap-3">
                    {input("days", "Days per week", "1 to 7")}
                    {input("minutes", "Minutes per session", "1 to 180")}
                </div>
            )}
        </>,
        <>
            {choices("Food preference", d.diet, [["balanced", "Balanced"], ["high_carb", "More carbs", "Such as rice and bread"], ["low_carb", "Fewer carbs", "More fat"]], (v) => form.setData("diet", v))}
            {choices("Meals per day", d.meals, ["2", "3", "4", "5", "6"].map((n) => [n, n]), (v) => form.setData("meals", v))}
            <label className="flex gap-3 text-sm">
                <input type="checkbox" checked={d.plant_based} onChange={(e) => form.setData("plant_based", e.target.checked)} />
                I eat mostly plant-based
            </label>
            {input("body_fat", "Body fat % (optional)", "Leave blank if unsure")}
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
            <div className="fixed inset-0 z-40 overflow-y-auto bg-[#faf6ea] text-[#2a0044]">
                <div className="mx-auto flex min-h-full max-w-xl flex-col px-5 py-6">
                    {done ? (
                        <div className="my-auto space-y-6 text-center">
                            <h1 className="text-3xl font-bold">Your daily plan is ready</h1>
                            <div
                                className="mx-auto grid size-56 place-items-center rounded-full"
                                style={{ background: `conic-gradient(#8e2f7a 0 ${a}%, #c59a1f ${a}% ${b}%, #6b3fa0 ${b}% 100%)` }}
                            >
                                <div className="grid size-44 place-content-center rounded-full bg-[#faf6ea]">
                                    <span className="text-4xl font-bold">{target?.toLocaleString()}</span>
                                    <span className="text-sm">kcal a day</span>
                                </div>
                            </div>
                            <dl className="grid grid-cols-3">
                                {[["Protein", profile.protein, "#8e2f7a"], ["Carbs", profile.carbs, "#c59a1f"], ["Fat", profile.fat, "#6b3fa0"]].map(([name, grams, color]) => (
                                    <div key={name}>
                                        <dt className="text-sm font-semibold" style={{ color }}>{name}</dt>
                                        <dd className="text-2xl font-bold">{grams} g</dd>
                                    </div>
                                ))}
                            </dl>
                            <p className="text-sm">This is an estimate, not medical advice. You can change it anytime in Settings.</p>
                            <button type="button" className={primary} onClick={() => router.visit("/dashboard")}>
                                Go to dashboard
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={next} noValidate className="flex flex-1 flex-col gap-6">
                            <div className="flex items-center justify-between text-sm">
                                <span>Step {step + 1} of {steps.length}</span>
                                <button type="button" onClick={skip} className="underline">Skip setup for now</button>
                            </div>
                            <div className="flex gap-1.5" aria-hidden>
                                {steps.map(([title], i) => (
                                    <div key={title} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-[#520066]" : "bg-[#eadfbd]"}`} />
                                ))}
                            </div>
                            <div>
                                <h1 className="text-3xl font-bold">{steps[step][0]}</h1>
                                <p className="mt-1">{steps[step][1]}</p>
                            </div>
                            <div className="space-y-5">{screens[step]}</div>
                            {Object.values(form.errors).map((e) => (
                                <div key={e}>{hint(e)}</div>
                            ))}
                            <div className="sticky bottom-0 mt-auto flex justify-between bg-[#faf6ea] py-3">
                                <button type="button" onClick={() => setStep(step - 1)} className={`text-sm font-semibold ${step ? "" : "invisible"}`}>
                                    Back
                                </button>
                                <button disabled={!ready || form.processing} className={primary}>
                                    {step < steps.length - 1 ? "Continue" : form.processing ? "Saving…" : "Create my plan"}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </>
    );
}