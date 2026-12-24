import { Link, usePage } from "@inertiajs/react";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState, type PropsWithChildren } from "react";
import { home } from "@/routes";

type Props = PropsWithChildren<{ title?: string; description?: string }>;

const theme = [
    "[--primary:#6557d6] [--primary-foreground:#ffffff] [--ring:#6557d6]",
    "[&_[data-slot=input]]:h-12 [&_[data-slot=input]]:rounded-full [&_[data-slot=input]]:border-transparent [&_[data-slot=input]]:bg-[#f4f2fa] [&_[data-slot=input]]:px-4 dark:[&_[data-slot=input]]:bg-white/5",
    "[&_.has-icon_input]:pl-11",
    "[&_[data-slot=button]]:h-12 [&_[data-slot=button]]:rounded-full [&_[data-slot=button]]:font-bold",
].join(" ");

const muted = "text-sm text-[#6d6985] dark:text-[#b5b0cc]";

export default function AuthSimpleLayout({ children, title, description }: Props) {
    const { url } = usePage();
    const signup = url.startsWith("/register");
    const login = url.startsWith("/login");
    const [returning, setReturning] = useState(false);

    // Set by the login and sign-up pages, so it only knows about this browser
    useEffect(() => {
        try {
            setReturning(localStorage.getItem("nourish-returning") === "1");
        } catch {
            // Storage is blocked: keep the first-visit wording
        }
    }, []);

    return (
        <div className="flex min-h-svh items-center justify-center bg-linear-to-br from-[#f0ecfd] via-[#e8e3fb] to-[#e0defa] p-4 font-sans text-[#1f1a3d] dark:from-[#2a2350] dark:via-[#232042] dark:to-[#1c1736] dark:text-[#f6f4ff]">
            <div className="grid w-full max-w-md overflow-hidden rounded-[32px] bg-white shadow-[0_30px_60px_rgba(60,40,120,0.16)] lg:max-w-4xl lg:grid-cols-[5fr_7fr] dark:bg-[#262047]">
                <aside className="hidden flex-col justify-between gap-8 bg-[#f5f3fb] p-8 lg:flex dark:bg-[#211c40]">
                    <div>
                        <p className="text-sm font-extrabold tracking-[0.2em] text-[#ee5b8c]">NOURISH</p>
                        <p className="mt-8 text-2xl leading-tight font-extrabold tracking-tight text-balance">
                            {signup ? "Start building kinder nutrition habits." : returning ? "Good to see you back today." : "Nice to have you here."}
                        </p>
                        <p className={`mt-3 leading-relaxed ${muted}`}>
                            {signup
                                ? "Create your account, then set calorie and macro targets just for you."
                                : returning
                                  ? "Pick up where you left off with your daily ring, meals and macro goals."
                                  : "Log in to follow your daily ring, meals and macro goals."}
                        </p>
                    </div>
                    {signup ? (
                        <div className="grid grid-cols-2 gap-3 text-center text-[#1f1a3d]">
                            {[["Custom macros", "Tailored to you", "bg-[#cfc6fa]"], ["Snap and log", "In seconds", "bg-[#e8e3fb]"]].map(([name, text, tone]) => (
                                <div key={name} className={`rounded-3xl p-5 ${tone}`}>
                                    <p className="text-sm font-bold">{name}</p>
                                    <p className="mt-1 text-xs">{text}</p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div aria-hidden className="flex items-center justify-between rounded-3xl bg-white p-4 shadow-lg dark:bg-[#2f2858]">
                            <div>
                                <p className="text-xs font-bold text-[#6557d6] dark:text-[#b4a9ff]">Example daily goal</p>
                                <p className="mt-1 font-extrabold">1,340 / 2,200</p>
                            </div>
                            <div className="grid size-20 place-items-center rounded-full" style={{ background: "conic-gradient(#6557d6 61%, rgba(125,121,148,0.15) 0)" }}>
                                <span className="grid size-16 place-items-center rounded-full bg-white text-lg font-extrabold dark:bg-[#2f2858]">61%</span>
                            </div>
                        </div>
                    )}
                </aside>

                <main className={`p-6 sm:px-12 sm:py-7 ${theme}`}>
                    <Link href={home()} className={`inline-flex items-center gap-1.5 rounded-full bg-[#f4f2fa] px-4 py-2 font-semibold dark:bg-white/5 ${muted}`}>
                        <ArrowLeft className="size-4" /> Home
                    </Link>
                    <p className="mt-4 text-sm font-extrabold tracking-[0.2em] text-[#ee5b8c] lg:hidden">NOURISH</p>
                    <h1 className="mt-4 text-2xl font-extrabold tracking-tight">{login ? (returning ? "Welcome back" : "Log in to Nourish") : title}</h1>
                    <p className={`mt-1 mb-5 ${muted}`}>{login && !returning ? "Enter your details to open your diary." : description}</p>
                    {children}
                </main>
            </div>
        </div>
    );
}