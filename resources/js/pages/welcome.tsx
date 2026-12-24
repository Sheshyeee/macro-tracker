import { Head, Link, usePage } from "@inertiajs/react";
import {
    BookOpen,
    Camera,
    ChartColumn,
    Check,
    CirclePlus,
    Heart,
    SlidersHorizontal,
    Sparkles,
    Image as ImageIcon,
    Menu,
    Moon,
    Sun,
    Target,
    X,
} from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { useAppearance } from "@/hooks/use-appearance";
import { dashboard, login, register } from "@/routes";

const nav = [
    ["Features", "#features"],
    ["How it works", "#how"],
    ["Philosophy", "#philosophy"],
];

const card =
    "rounded-[28px] bg-white shadow-[0_10px_30px_rgba(60,40,90,0.07)] dark:bg-[#262047] dark:shadow-none";
const muted = "text-[#6d6985] dark:text-[#b5b0cc]";
const primary =
    "h-12 rounded-full bg-[#6557d6] px-7 font-bold text-white hover:bg-[#5245b8]";
const secondary =
    "inline-flex h-12 items-center justify-center rounded-full bg-white px-7 text-sm font-bold text-[#1f1a3d] shadow-sm hover:text-[#5245b8] dark:bg-white/10 dark:text-white";
const wrap = "mx-auto w-full max-w-6xl px-5";
const h2 = "text-3xl font-extrabold tracking-tight text-balance sm:text-4xl";
const gradient =
    "bg-linear-to-br from-[#f0ecfd] via-[#e8e3fb] to-[#e0defa] dark:from-[#2a2350] dark:via-[#2a2350] dark:to-[#272056]";

const features = [
    {
        icon: Camera,
        title: "Plate scanner",
        text: "Take a photo of your meal, check the estimated grams and macros, then save it.",
        image: "/images/scanner.jpg",
        tone: "",
    },
    {
        icon: Target,
        title: "Macro targets",
        text: "See protein, carbs and fat against your daily targets at a glance.",
        tone: "bg-[#cfc6fa]! text-[#1f1a3d]",
    },
    {
        icon: ChartColumn,
        title: "Weekly trends",
        text: "Compare this week with last week and see your daily average.",
        tone: "bg-[#8b7cf0]! text-[#1f1a3d]",
    },
    {
        icon: BookOpen,
        title: "Food diary",
        text: "Look back at breakfast, lunch, snacks and dinner for any day.",
        image: "/images/bowl.jpg",
        tone: "",
    },
];

const methods = [
    {
        icon: Camera,
        title: "Scan with camera",
        tag: "Recommended",
        text: "Point your camera at a plate to recognize the meal and see its nutrition breakdown.",
        tone: "bg-[#ece9fd] text-[#6557d6] dark:text-[#b4a9ff]",
    },
    {
        icon: ImageIcon,
        title: "Upload a photo",
        tag: "Quick",
        text: "Pick a saved meal photo from your gallery or screenshots to analyze.",
        tone: "bg-[#f0ecfd] text-[#6557d6]",
    },
    {
        icon: CirclePlus,
        title: "Add food manually",
        tag: "Manual",
        text: "Search the nutrition database and set exact portions in grams.",
        tone: "bg-[#ece9fd] text-[#6557d6]",
    },
];

const promises = [
    [Heart, "Encouraging visual feedback with zero guilt framing"],
    [SlidersHorizontal, "Guided 4-step setup that works out your macro goals"],
    [Sparkles, "Seamless experience across phone, tablet, and desktop"],
] as const;

const perks = [
    ["Balanced plan", "25% protein, 45% carbs, 30% fat"],
    ["Flexible logging", "Camera, upload or search"],
    ["Instant syncing", "Updates diary and charts live"],
];

const steps = [
    [
        "Snap your plate",
        "Use your camera, upload a photo, or add a food yourself.",
        "/images/step-snap.jpg",
    ],
    [
        "Adjust the portion",
        "Fine-tune the estimated grams before you save.",
        "/images/step-adjust.jpg",
    ],
    [
        "Watch your progress",
        "Your daily ring and weekly chart update as you log.",
        "/images/step-progress.jpg",
    ],
];

function LoginDialog({ children }: { children: ReactNode }) {
    return (
        <Dialog>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="rounded-3xl p-8 font-sans sm:max-w-sm">
                <DialogHeader className="items-center text-center sm:text-center">
                    <img
                        src="/logo.png"
                        alt=""
                        className="size-14 object-contain"
                    />
                    <p className="text-xs font-extrabold tracking-[0.2em] text-[#ee5b8c]">
                        NOURISH
                    </p>
                    <DialogTitle className="text-2xl tracking-tight">
                        Log in
                    </DialogTitle>
                    <DialogDescription>
                        Choose how you want to continue.
                    </DialogDescription>
                </DialogHeader>
                <a
                    href="/auth/google/redirect"
                    className="flex h-12 w-full items-center justify-center gap-3 rounded-full border border-[#dadce0] bg-white text-sm font-semibold text-[#1f1f1f] shadow-sm transition hover:bg-[#f8f9fa] hover:shadow-md focus-visible:ring-2 focus-visible:ring-[#0b57d0] focus-visible:outline-none"
                >
                    <FcGoogle aria-hidden className="size-5" />
                    Continue with Google
                </a>
                <Button variant="outline" className="h-12 rounded-full" asChild>
                    <Link href={login()}>Log in with email</Link>
                </Button>
            </DialogContent>
        </Dialog>
    );
}

export default function Welcome() {
    const { auth } = usePage().props;
    const { updateAppearance } = useAppearance();
    const [open, setOpen] = useState(false);

    const cta = (label: string) => (
        <Button className={primary} asChild>
            <Link href={auth.user ? dashboard() : register()}>
                {auth.user ? "Go to dashboard" : label}
            </Link>
        </Button>
    );

    const links = nav.map(([label, href]) => (
        <a
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className={`py-2 text-sm font-semibold hover:text-[#6557d6] ${muted}`}
        >
            {label}
        </a>
    ));

    return (
        <>
            <Head title="Welcome" />
            {/* overflow-x-clip (not hidden) keeps the sticky header working */}
            <div className="min-h-svh overflow-x-clip bg-[#f5f3f7] font-sans text-[#1f1a3d] dark:bg-[#1c1736] dark:text-[#f6f4ff]">
                <style>
                    {
                        "@keyframes float{50%{transform:translateY(-12px)}}@keyframes drift{50%{transform:translate(40px,30px) scale(1.25)}}@keyframes marquee{to{transform:translateX(-50%)}}"
                    }
                </style>
                <header className="sticky top-0 z-40 px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
                    <div className="mx-auto max-w-6xl rounded-[28px] border border-white/70 bg-white/80 shadow-[0_10px_30px_rgba(90,50,130,0.12)] backdrop-blur-xl dark:border-white/10 dark:bg-[#262047]/85">
                        <div className="flex h-14 items-center justify-between gap-3 pr-2 pl-4">
                            <a
                                href="#top"
                                className="flex items-center gap-2 text-sm font-extrabold tracking-[0.2em] text-[#ee5b8c]"
                            >
                                <img
                                    src="/logo.png"
                                    alt=""
                                    className="size-8 object-contain"
                                />
                                NOURISH
                            </a>
                            <nav className="hidden gap-7 md:flex">{links}</nav>
                            <div className="flex items-center gap-2">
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
                                    className="grid size-10 place-items-center rounded-full hover:bg-[#ece9fd] dark:hover:bg-white/10"
                                >
                                    <Moon className="size-4 dark:hidden" />
                                    <Sun className="hidden size-4 dark:block" />
                                </button>
                                <div className="hidden items-center gap-2 md:flex">
                                    {!auth.user && (
                                        <LoginDialog>
                                            <Button
                                                variant="ghost"
                                                className="rounded-full font-bold"
                                            >
                                                Log in
                                            </Button>
                                        </LoginDialog>
                                    )}
                                    <Button
                                        className="h-10 rounded-full bg-[#6557d6] px-5 font-bold text-white hover:bg-[#5245b8]"
                                        asChild
                                    >
                                        <Link
                                            href={
                                                auth.user
                                                    ? dashboard()
                                                    : register()
                                            }
                                        >
                                            {auth.user
                                                ? "Dashboard"
                                                : "Get started"}
                                        </Link>
                                    </Button>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Menu"
                                    aria-expanded={open}
                                    onClick={() => setOpen(!open)}
                                    className="grid size-10 place-items-center rounded-full bg-[#ece9fd] text-[#6557d6] dark:text-[#b4a9ff] md:hidden dark:bg-[#3a2d62]"
                                >
                                    {open ? (
                                        <X className="size-5" />
                                    ) : (
                                        <Menu className="size-5" />
                                    )}
                                </button>
                            </div>
                        </div>
                        {open && (
                            <div className="flex flex-col gap-1 px-4 pb-4 md:hidden">
                                {links}
                                {!auth.user && (
                                    <LoginDialog>
                                        <button
                                            type="button"
                                            className={secondary}
                                        >
                                            Log in
                                        </button>
                                    </LoginDialog>
                                )}
                                {cta("Get started")}
                            </div>
                        )}
                    </div>
                </header>

                <main id="top">
                    <section
                        className={`${gradient} relative -mt-[calc(env(safe-area-inset-top)+4.25rem)] flex min-h-svh flex-col overflow-hidden pt-26 pb-3`}
                    >
                        <div
                            aria-hidden
                            className="absolute -top-20 -left-20 size-72 rounded-full bg-[#8b7cf0]/55 blur-3xl motion-safe:animate-[drift_9s_ease-in-out_infinite]"
                        />
                        <div
                            aria-hidden
                            className="absolute -right-16 bottom-0 size-80 rounded-full bg-[#6557d6]/50 blur-3xl motion-safe:animate-[drift_11s_ease-in-out_infinite]"
                        />
                        <div
                            className={`${wrap} relative flex flex-1 flex-col text-center`}
                        >
                            <div className="mx-auto max-w-3xl">
                                <p className="mb-2 text-xs font-bold tracking-[0.12em] text-[#5245b8] dark:text-[#b4a9ff] uppercase">
                                    Friendly nutrition tracking
                                </p>
                                <h1 className="text-4xl leading-[1.1] font-extrabold tracking-tight text-balance sm:text-5xl">
                                    Nutrition tracking that feels gentle and
                                    effortless.
                                </h1>
                                <p className={`mx-auto mt-3 max-w-lg ${muted}`}>
                                    Snap a photo of your plate, see your
                                    calories and macros at a glance, and build
                                    calmer eating habits.
                                </p>
                                <div className="mt-4 flex flex-col justify-center gap-3 sm:flex-row">
                                    {cta("Get started free")}
                                    <a href="#how" className={secondary}>
                                        See how it works
                                    </a>
                                </div>
                            </div>

                            {/* The phone starts at the top of the preview, so it shows on first load */}
                            <div
                                id="preview"
                                className="relative mx-auto mt-3 min-h-60 flex-1 w-full max-w-3xl scroll-mt-24"
                            >
                                <div className="absolute top-10 bottom-0 left-0 w-[80%] -rotate-3 rounded-3xl bg-white p-2 shadow-[0_30px_60px_rgba(90,50,130,0.25)] dark:bg-[#262047]">
                                    <img
                                        src="/images/dashboard-desktop.png"
                                        alt="Nourish dashboard on desktop"
                                        className="h-full w-full rounded-2xl object-cover object-top"
                                    />
                                </div>
                                <div className="absolute top-0 right-[4%] h-full motion-safe:animate-[float_6s_ease-in-out_infinite]">
                                    <div className="h-full rotate-3 rounded-[32px] bg-[#1f1a3d] p-1.5 shadow-2xl">
                                        <img
                                            src="/images/dashboard-mobile.png"
                                            alt="Nourish dashboard on mobile"
                                            className="aspect-[9/19] h-full rounded-[26px] object-cover object-top"
                                        />
                                    </div>
                                </div>
                                <div
                                    aria-hidden
                                    className="absolute bottom-24 -left-32 hidden lg:flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#1f1a3d] shadow-xl motion-safe:animate-[float_5s_ease-in-out_infinite]"
                                >
                                    <span className="grid size-8 place-items-center rounded-full bg-[#ece9fd] text-[#6557d6] dark:text-[#b4a9ff]">
                                        <Camera className="size-4" />
                                    </span>
                                    Scan your plate
                                </div>
                                <div
                                    aria-hidden
                                    className="absolute top-6 -left-28 hidden lg:block rounded-2xl bg-[#cfc6fa] px-4 py-2 text-sm font-extrabold text-[#1f1a3d] shadow-xl motion-safe:animate-[float_7s_ease-in-out_infinite]"
                                >
                                    78g protein
                                </div>
                                <div
                                    aria-hidden
                                    className="absolute -right-28 bottom-28 hidden lg:block rounded-2xl bg-[#8b7cf0] px-4 py-2 text-sm font-extrabold text-[#1f1a3d] shadow-xl motion-safe:animate-[float_4.5s_ease-in-out_infinite]"
                                >
                                    860 kcal left
                                </div>
                            </div>
                        </div>
                        <div
                            aria-hidden
                            className="relative z-10 -mx-4 -mt-12 -rotate-1 overflow-hidden bg-[#6557d6] py-4 text-white shadow-lg"
                        >
                            <div className="flex w-max motion-safe:animate-[marquee_50s_linear_infinite]">
                                {[0, 1].map((n) => (
                                    <p
                                        key={n}
                                        className="flex shrink-0 gap-8 pr-8 text-lg font-extrabold whitespace-nowrap"
                                    >
                                        {Array(2)
                                            .fill([
                                                "Breakfast",
                                                "Lunch",
                                                "Snacks",
                                                "Dinner",
                                                "Snap it",
                                                "See your trend",
                                                "Balance your macros",
                                            ])
                                            .flat()
                                            .map((word, i) => (
                                                <span key={i}>{word}</span>
                                            ))}
                                    </p>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section
                        id="features"
                        className={`${wrap} scroll-mt-20 pt-12 pb-20`}
                    >
                        <h2 className={`${h2} max-w-lg`}>
                            Everything you need for calm, consistent daily
                            habits.
                        </h2>
                        <div className="mt-10 grid gap-4 lg:grid-cols-5">
                            {features.map((f, i) => (
                                <article
                                    key={f.title}
                                    className={`${card} ${f.tone} transition duration-300 hover:-translate-y-2 hover:rotate-1 hover:shadow-xl flex flex-col justify-between gap-5 p-7 sm:flex-row sm:items-center ${i === 0 || i === 3 ? "lg:col-span-3" : "lg:col-span-2"}`}
                                >
                                    <div>
                                        <span className="grid size-10 place-items-center rounded-full bg-[#ece9fd] text-[#6557d6] dark:text-[#b4a9ff]">
                                            <f.icon className="size-5" />
                                        </span>
                                        <h3 className="mt-4 text-lg font-bold">
                                            {f.title}
                                        </h3>
                                        <p
                                            className={`mt-1 max-w-xs text-sm leading-relaxed ${f.tone ? "" : muted}`}
                                        >
                                            {f.text}
                                        </p>
                                    </div>
                                    {f.image && (
                                        <img
                                            src={f.image}
                                            alt=""
                                            loading="lazy"
                                            className="h-40 w-full rounded-3xl object-cover sm:size-36"
                                        />
                                    )}
                                </article>
                            ))}
                        </div>
                    </section>

                    <section className={`${wrap} pb-20`}>
                        <h2 className={h2}>Three ways to log a meal</h2>
                        <p className={`mt-3 ${muted}`}>
                            All entries can be edited anytime in your diary.
                        </p>
                        <ul className="mt-8 grid gap-4 md:grid-cols-3">
                            {methods.map((m) => (
                                <li
                                    key={m.title}
                                    className={`${card} flex gap-4 p-6`}
                                >
                                    <span
                                        className={`grid size-12 shrink-0 place-items-center rounded-full ${m.tone}`}
                                    >
                                        <m.icon className="size-5" />
                                    </span>
                                    <div>
                                        <h3 className="font-bold">{m.title}</h3>
                                        <p
                                            className={`text-xs font-semibold ${muted}`}
                                        >
                                            {m.tag}
                                        </p>
                                        <p
                                            className={`mt-2 text-sm leading-relaxed ${muted}`}
                                        >
                                            {m.text}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section
                        id="how"
                        className="scroll-mt-16 bg-white py-20 dark:bg-[#1f193b]"
                    >
                        <div className={wrap}>
                            <h2
                                className={`${h2} mx-auto max-w-lg text-center`}
                            >
                                Three easy steps to feel better about food.
                            </h2>
                            <ol className="mt-12 grid gap-5 md:grid-cols-3">
                                {steps.map(([title, text, image], i) => (
                                    <li
                                        key={title}
                                        className={`rounded-[28px] p-5 text-[#1f1a3d] transition-transform duration-300 hover:-translate-y-2 ${["bg-[#f0ecfd]", "bg-[#e8e3fb]", "bg-[#e0defa]"][i]}`}
                                    >
                                        <img
                                            src={image}
                                            alt=""
                                            loading="lazy"
                                            className="aspect-[16/9] w-full rounded-2xl object-cover"
                                        />
                                        <span className="mt-4 grid size-8 place-items-center rounded-full bg-[#ece9fd] text-xs font-bold text-[#5245b8] dark:text-[#b4a9ff]">
                                            {i + 1}
                                        </span>
                                        <h3 className="mt-3 font-bold">
                                            {title}
                                        </h3>
                                        <p className="mt-1 text-sm">{text}</p>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </section>

                    <section
                        id="philosophy"
                        className={`${wrap} grid scroll-mt-20 items-center gap-10 pt-20 lg:grid-cols-2`}
                    >
                        <div>
                            <h2 className={`${h2} max-w-md`}>
                                Warm guidance instead of harsh calorie warnings.
                            </h2>
                            <p
                                className={`mt-4 max-w-md leading-relaxed ${muted}`}
                            >
                                Most nutrition trackers look like spreadsheets.
                                Nourish welcomes you with calm colors, generous
                                space and clear targets set to your own pace.
                            </p>
                            <ul className="mt-6 space-y-3">
                                {promises.map(([Icon, text]) => (
                                    <li
                                        key={text}
                                        className="flex items-center gap-3 text-sm font-medium"
                                    >
                                        <span
                                            className={`${card} grid size-9 shrink-0 place-items-center !rounded-full text-[#6557d6] dark:text-[#b4a9ff]`}
                                        >
                                            <Icon className="size-4" />
                                        </span>
                                        {text}
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div
                            className={`${card} grid items-center gap-6 p-6 sm:grid-cols-2`}
                        >
                            <div className="text-center">
                                <div
                                    className="mx-auto grid size-36 place-items-center rounded-full"
                                    style={{
                                        background:
                                            "conic-gradient(#6557d6 76%, rgba(125,121,148,0.15) 0)",
                                    }}
                                >
                                    <span className="grid size-30 place-items-center rounded-full bg-white text-3xl font-extrabold dark:bg-[#262047]">
                                        76%
                                    </span>
                                </div>
                                <p
                                    className={`mt-3 text-xs font-semibold ${muted}`}
                                >
                                    Example: 1,680 of 2,200 kcal
                                </p>
                            </div>
                            <ul className="space-y-3">
                                {perks.map(([title, text]) => (
                                    <li
                                        key={title}
                                        className="flex gap-3 rounded-2xl bg-[#f5f3f7] p-3 dark:bg-white/5"
                                    >
                                        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#dcefe8] text-[#2f8f6b]">
                                            <Check className="size-3.5" />
                                        </span>
                                        <div>
                                            <p className="text-sm font-bold">
                                                {title}
                                            </p>
                                            <p className={`text-xs ${muted}`}>
                                                {text}
                                            </p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </section>

                    <section className={`${wrap} py-20`}>
                        <div className="rounded-[32px] bg-linear-to-br from-[#6557d6] to-[#43398f] px-6 py-14 text-center text-white">
                            <h2 className={`${h2} mx-auto max-w-md`}>
                                Ready to make daily nutrition feel lighter?
                            </h2>
                            <p className="mx-auto mt-4 max-w-md text-sm">
                                Create your account, set up your targets, and
                                see your own dashboard.
                            </p>
                            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                                <Link
                                    href={auth.user ? dashboard() : register()}
                                    className={secondary}
                                >
                                    {auth.user
                                        ? "Go to dashboard"
                                        : "Create free account"}
                                </Link>
                                {!auth.user && (
                                    <LoginDialog>
                                        <button
                                            type="button"
                                            className={secondary}
                                        >
                                            Log in to existing account
                                        </button>
                                    </LoginDialog>
                                )}
                            </div>
                        </div>
                    </section>
                </main>

                <footer className="border-t border-[#ece9f1] pb-[env(safe-area-inset-bottom)] dark:border-[#383060]">
                    <div
                        className={`${wrap} flex flex-col items-center justify-between gap-3 py-8 text-center md:flex-row`}
                    >
                        <p className="text-sm font-extrabold tracking-[0.2em] text-[#ee5b8c]">
                            NOURISH
                        </p>
                        <nav className="flex flex-wrap justify-center gap-6">
                            {links}
                        </nav>
                        <p className={`text-xs ${muted}`}>
                            © {new Date().getFullYear()} Nourish
                        </p>
                    </div>
                </footer>
            </div>
        </>
    );
}
