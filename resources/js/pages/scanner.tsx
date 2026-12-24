import { Head, Link, router, usePage } from "@inertiajs/react";
import {
    ArrowLeft,
    ArrowRight,
    Camera,
    Check,
    ChevronRight,
    CirclePlus,
    Image as ImageIcon,
    Loader2,
    Minus,
    Plus,
    Sparkles,
    SwitchCamera,
    Trash2,
    Upload,
    X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { toast } from "sonner";
import { scanner } from "@/routes";
import { MobileHeader } from "@/components/mobile-header";
import {
    getSelectedDate,
    localToday,
    setSelectedDate,
} from "@/lib/selected-date";

type Food = {
    name: string;
    grams: number;
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
    confidence: number;
    basis: string;
};
type Stage = "choose" | "camera" | "preview" | "loading" | "result";

const meals = ["Breakfast", "Lunch", "Snacks", "Dinner"];
const mealTimes: Record<string, string> = {
    Breakfast: "08:00:00",
    Lunch: "12:00:00",
    Snacks: "15:00:00",
    Dinner: "19:00:00",
};
const mealNow = () => {
    const h = new Date().getHours();
    return h < 11
        ? "Breakfast"
        : h < 15
          ? "Lunch"
          : h < 17
            ? "Snacks"
            : "Dinner";
};
// Device's local date and time as "YYYY-MM-DD HH:MM:SS"
const localNow = () =>
    new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 19)
        .replace("T", " ");

const card =
    "rounded-[28px] bg-white p-5 shadow-[0_10px_30px_rgba(60,40,90,0.06)] dark:bg-[#262047] dark:shadow-none";
const muted = "text-xs text-[#7d7994] dark:text-[#a9a3c4]";
const soft = "bg-[#f5f3f7] dark:bg-[#322a5a]";
const line = "border-[#ece9f1] dark:border-[#383060]";
const solid =
    "flex items-center justify-center gap-2 rounded-full bg-[#ee5b8c] px-5 py-3 text-sm font-bold text-white disabled:opacity-50";
const outline = `flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-bold ${soft}`;
const option = `flex w-full cursor-pointer items-center gap-4 rounded-3xl border p-4 text-left hover:border-[#ee5b8c] focus-within:border-[#ee5b8c] ${line}`;

async function post<T>(url: string, body: object): Promise<T> {
    const token = decodeURIComponent(
        document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? "",
    );
    const res = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            "X-XSRF-TOKEN": token,
        },
        body: JSON.stringify(body),
    });
    const text = await res.text();
    let data;
    try {
        data = JSON.parse(text);
    } catch {
        throw new Error(
            `Server error ${res.status}: ${text
                .replace(/<[^>]*>/g, " ")
                .replace(/\s+/g, " ")
                .trim()
                .slice(0, 300)}`,
        );
    }
    if (!res.ok) throw new Error(data.message ?? "Something went wrong.");
    return data;
}

// The full error stays on the page, so the toast keeps it short
function failed(title: string, error: unknown) {
    const { message } = error as Error;
    toast.error(title, {
        description:
            error instanceof TypeError
                ? "Check your internet and try again."
                : message.startsWith("Server error")
                  ? "Please try again."
                  : message,
    });
}

// Shrinks the picture so uploads are fast and cheaper to analyze
function toJpeg(source: CanvasImageSource, width: number, height: number) {
    const scale = Math.min(1, 1536 / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;
    canvas
        .getContext("2d")!
        .drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.9);
}

function Info({
    icon: Icon,
    tone,
    title,
    tag,
    text,
}: {
    icon: typeof Camera;
    tone: string;
    title: string;
    tag: string;
    text: string;
}) {
    return (
        <>
            <span
                className={`grid size-12 shrink-0 place-items-center rounded-full ${tone}`}
            >
                <Icon className="size-5" />
            </span>
            <span className="flex-1">
                <span className="block text-sm font-bold">
                    {title}{" "}
                    <span className={`font-normal ${muted}`}>· {tag}</span>
                </span>
                <span className={`mt-1 block ${muted}`}>{text}</span>
            </span>
            <span
                className={`grid size-8 shrink-0 place-items-center rounded-full ${soft}`}
            >
                <ChevronRight className="size-4" />
            </span>
        </>
    );
}

export default function Scanner() {
    const video = useRef<HTMLVideoElement>(null);
    const [stage, setStage] = useState<Stage>("choose");
    const [cameraOn, setCameraOn] = useState(false);
    const [facing, setFacing] = useState<"environment" | "user">("environment");
    const [image, setImage] = useState("");
    const query = new URLSearchParams(usePage().url.split("?")[1]);
    const [day, setDay] = useState(
        () => query.get("date") ?? getSelectedDate(),
    );
    useEffect(() => setSelectedDate(day), [day]);
    const [meal, setMeal] = useState(() =>
        meals.includes(query.get("meal") ?? "")
            ? query.get("meal")!
            : mealNow(),
    );
    const [typed, setTyped] = useState("");
    const [names, setNames] = useState<string[]>([]);
    const [items, setItems] = useState<Food[]>([]);
    const [error, setError] = useState("");
    const [notes, setNotes] = useState("");
    const [adding, setAdding] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (stage !== "camera" || !cameraOn) return;
        let stream: MediaStream | undefined;
        let cancelled = false;
        const fail = (message: string) => {
            setError(message);
            toast.error("Couldn't open the camera", { id: "camera" });
            setCameraOn(false);
        };
        if (!navigator.mediaDevices?.getUserMedia) {
            fail(
                'Live camera needs HTTPS or localhost. Use "Take or upload photo" instead.',
            );
            return;
        }
        navigator.mediaDevices
            .getUserMedia({
                video: { facingMode: { ideal: facing } },
                audio: false,
            })
            .then((s) => {
                if (cancelled) return s.getTracks().forEach((t) => t.stop());
                stream = s;
                if (video.current) video.current.srcObject = s;
            })
            .catch(
                () =>
                    !cancelled &&
                    fail(
                        "Could not open the camera. Allow camera access, or upload a photo.",
                    ),
            );
        return () => {
            cancelled = true;
            stream?.getTracks().forEach((t) => t.stop());
        };
    }, [stage, cameraOn, facing]);

    const openCamera = () => {
        setError("");
        setStage("camera");
        setCameraOn(true);
    };
    const restart = () => {
        setError("");
        setCameraOn(false);
        setStage("choose");
    };
    const preview = (data: string) => {
        setImage(data);
        setNotes("");
        setCameraOn(false);
        setError("");
        setStage("preview");
    };
    const capture = () => {
        const v = video.current;
        if (v?.videoWidth) preview(toJpeg(v, v.videoWidth, v.videoHeight));
    };
    const load = async (file?: File) => {
        if (!file) return;
        try {
            const bitmap = await createImageBitmap(file);
            preview(toJpeg(bitmap, bitmap.width, bitmap.height));
        } catch {
            setError("That image could not be read. Try a JPG or PNG.");
            toast.error("Couldn't read that image", {
                description: "Try a JPG or PNG.",
            });
        }
    };
    const upload = (e: ChangeEvent<HTMLInputElement>) => {
        load(e.target.files?.[0]);
        e.target.value = "";
    };
    const drop = (e: DragEvent) => {
        e.preventDefault();
        load(e.dataTransfer.files[0]);
    };

    const analyze = async () => {
        setStage("loading");
        setNames([]);
        setError("");
        try {
            const { foods } = await post<{ foods: string[] }>(
                "/scanner/identify",
                { image },
            );
            if (!foods.length)
                throw new Error("No food found. Try another photo.");
            setNames(foods);
            const data = await post<{ items: Food[] }>("/scanner/nutrition", {
                image,
                foods,
                notes,
            });
            setItems(data.items);
            setStage("result");
            toast.success("Food detected");
        } catch (e) {
            setError((e as Error).message);
            setStage("preview");
            failed("Couldn't read the photo", e);
        }
    };

    const estimateTyped = async () => {
        setImage("");
        setNames([]);
        setError("");
        setStage("loading");
        try {
            const data = await post<{ items: Food[] }>("/scanner/nutrition", {
                notes: typed.trim(),
            });
            if (!data.items.length)
                throw new Error("No food found in what you typed.");
            setItems(data.items);
            setStage("result");
            toast.success("Food estimated");
        } catch (e) {
            setError((e as Error).message);
            setStage("choose");
            failed("Couldn't estimate that", e);
        }
    };

    const addFood = async () => {
        const name = window.prompt("Food name")?.trim();
        if (!name) return;
        setAdding(true);
        try {
            const data = await post<{ items: Food[] }>("/scanner/nutrition", {
                foods: [name],
            });
            if (!data.items.length) throw new Error("No food found.");
            setItems((list) => [...list, ...data.items]);
            toast.success("Food added to the list");
        } catch (e) {
            setError((e as Error).message);
            failed("Couldn't add that food", e);
        }
        setAdding(false);
    };

    const addToDiary = async () => {
        setSaving(true);
        let thumbnail: string | null = null;
        if (image) {
            const photo = new Image();
            photo.src = image;
            await photo.decode();
            const thumb = document.createElement("canvas");
            thumb.width = thumb.height = 160;
            const side = Math.min(photo.width, photo.height);
            thumb
                .getContext("2d")!
                .drawImage(
                    photo,
                    (photo.width - side) / 2,
                    (photo.height - side) / 2,
                    side,
                    side,
                    0,
                    0,
                    160,
                    160,
                );
            thumbnail = thumb.toDataURL("image/jpeg", 0.8);
        }
        // Use the real time only for today's current meal, otherwise a usual mealtime
        const now = localNow();
        const eatenAt =
            day === now.slice(0, 10) && meal === mealNow()
                ? now
                : `${day} ${mealTimes[meal]}`;
        router.post(
            "/diary",
            {
                type: meal,
                eaten_at: eatenAt,
                thumbnail,
                items: items.map((f) => ({
                    name: f.name,
                    grams: f.grams,
                    kcal: (f.kcal * f.grams) / 100,
                    protein: (f.protein * f.grams) / 100,
                    carbs: (f.carbs * f.grams) / 100,
                    fat: (f.fat * f.grams) / 100,
                })),
            },
            {
                onSuccess: () => toast.success("Meal added"),
                onError: (errors) => {
                    setError(Object.values(errors)[0]);
                    toast.error("Couldn't add the meal", {
                        description: Object.values(errors)[0],
                    });
                },
                onFinish: () => setSaving(false),
            },
        );
    };

    const resize = (index: number, step: number) =>
        setItems((list) =>
            list.map((f, i) =>
                i === index ? { ...f, grams: Math.max(10, f.grams + step) } : f,
            ),
        );
    const part = (f: Food, key: "kcal" | "protein" | "carbs" | "fat") =>
        (f[key] * f.grams) / 100;
    const total = (key: "kcal" | "protein" | "carbs" | "fat") =>
        Math.round(items.reduce((s, f) => s + part(f, key), 0));

    const mealPicker = (
        <div className="flex flex-wrap gap-2">
            {meals.map((m) => (
                <button
                    key={m}
                    type="button"
                    onClick={() => setMeal(m)}
                    aria-pressed={meal === m}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold ${meal === m ? "bg-[#ee5b8c] text-white" : soft}`}
                >
                    {m}
                </button>
            ))}
        </div>
    );
    const photoInput = (
        <input
            type="file"
            accept="image/*"
            onChange={upload}
            className="sr-only"
        />
    );

    return (
        <>
            <Head title="Scanner" />
            <div
                onDragOver={(e) => stage === "camera" && e.preventDefault()}
                onDrop={(e) => stage === "camera" && drop(e)}
                className={`${stage === "camera" ? "xl:h-svh xl:flex-none" : ""} flex flex-1 flex-col gap-4 bg-[#f5f3f7] p-4 text-[#1f1a3d] md:p-8 dark:bg-[#1c1736] dark:text-[#f6f4ff]`}
            >
                {/* The camera screen has its own header and needs the height */}
                {stage !== "camera" && <MobileHeader />}
                <div
                    className={`mx-auto my-auto w-full space-y-4 ${stage === "camera" ? "flex min-h-0 flex-1 flex-col" : stage === "result" ? "max-w-5xl" : stage === "choose" ? "max-w-lg" : "max-w-2xl"}`}
                >
                    {error && (
                        <p
                            role="alert"
                            className="rounded-2xl bg-red-50 p-3 text-sm text-red-700"
                        >
                            {error}
                        </p>
                    )}
                    {stage !== "choose" && stage !== "camera" && (
                        <div className="flex items-center justify-between gap-3">
                            {stage === "loading" ? (
                                <span />
                            ) : (
                                <button
                                    type="button"
                                    onClick={restart}
                                    className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold dark:bg-[#262047]"
                                >
                                    <ArrowLeft className="size-4" />{" "}
                                    {stage === "preview"
                                        ? "Retake photo"
                                        : "Change method"}
                                </button>
                            )}
                            <p className={muted}>
                                {meal} ·{" "}
                                {new Date(`${day}T00:00:00`).toLocaleDateString(
                                    "en-US",
                                    {
                                        weekday: "long",
                                        month: "short",
                                        day: "numeric",
                                    },
                                )}
                            </p>
                        </div>
                    )}

                    {stage === "choose" && (
                        <section className={`${card} space-y-3 md:p-6`}>
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-[10px] font-extrabold tracking-wider text-[#ee5b8c] uppercase">
                                        Log a meal
                                    </p>
                                    <h1 className="text-xl font-extrabold md:text-2xl">
                                        How would you like to add?
                                    </h1>
                                    <p className={muted}>
                                        Choose the fastest way to record what
                                        you ate.
                                    </p>
                                </div>
                            </div>
                            <label className="flex items-center justify-between gap-3 text-sm font-bold">
                                Log for date
                                <input
                                    type="date"
                                    value={day}
                                    max={localToday()}
                                    onChange={(e) =>
                                        e.target.value && setDay(e.target.value)
                                    }
                                    className={`rounded-full px-4 py-2 ${soft}`}
                                />
                            </label>
                            <button
                                type="button"
                                onClick={openCamera}
                                className={option}
                            >
                                <Info
                                    icon={Camera}
                                    tone="bg-[#fde6ef] text-[#ee5b8c]"
                                    title="Scan with camera"
                                    tag="Recommended"
                                    text="Point your camera at any plate for a nutrition estimate."
                                />
                            </button>
                            <label className={option}>
                                <Info
                                    icon={ImageIcon}
                                    tone="bg-[#f3e4fb] text-[#a86fd1]"
                                    title="Upload a photo"
                                    tag="Quick"
                                    text="Pick a saved meal photo from your gallery to analyze."
                                />
                                {photoInput}
                            </label>
                            <Link
                                href={`/foods?date=${day}&meal=${meal}`}
                                className={option}
                            >
                                <Info
                                    icon={CirclePlus}
                                    tone="bg-[#ffeadb] text-[#f47b36]"
                                    title="Add food manually"
                                    tag="Manual"
                                    text="Search foods and set exact portions in grams."
                                />
                            </Link>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    estimateTyped();
                                }}
                                className="flex gap-2"
                            >
                                <input
                                    value={typed}
                                    onChange={(e) => setTyped(e.target.value)}
                                    maxLength={300}
                                    aria-label="Type what you ate"
                                    placeholder="Or type it: 2 eggs, 1 cup rice"
                                    className={`min-w-0 flex-1 rounded-full px-4 text-sm ${soft}`}
                                />
                                <button
                                    disabled={!typed.trim()}
                                    className={solid}
                                >
                                    Estimate
                                </button>
                            </form>
                            <div
                                className={`flex items-center justify-between gap-3 border-t pt-3 ${line}`}
                            >
                                <p className={muted}>
                                    All entries can be edited anytime in your
                                    diary
                                </p>
                            </div>
                        </section>
                    )}

                    {stage === "camera" && (
                        <>
                            <header className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-[10px] font-extrabold tracking-wider text-[#ee5b8c] uppercase">
                                        Meal scanner
                                    </p>
                                    <h1 className="text-xl font-extrabold md:text-2xl">
                                        Snap or upload your plate
                                    </h1>
                                    <p className={muted}>
                                        Center your meal inside the frame for a
                                        portion estimate.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={restart}
                                    className="flex shrink-0 items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold dark:bg-[#262047]"
                                >
                                    <ArrowLeft className="size-4" /> Back
                                </button>
                            </header>

                            <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[1fr_18rem] xl:grid-rows-[minmax(0,1fr)]">
                                <section
                                    className={`${card} flex min-h-0 flex-col gap-3 !p-3`}
                                >
                                    <div
                                        className={`relative h-[60svh] min-h-0 overflow-hidden rounded-3xl xl:h-auto xl:flex-1 ${cameraOn ? "bg-[#1f1a3d]" : "bg-gradient-to-br from-[#fde6ef] via-[#f3e4fb] to-[#ffeadb] dark:from-[#3a2d62] dark:via-[#322a5a] dark:to-[#262047]"}`}
                                    >
                                        {cameraOn && (
                                            <video
                                                ref={video}
                                                autoPlay
                                                playsInline
                                                muted
                                                className="absolute inset-0 h-full w-full object-cover"
                                            />
                                        )}

                                        {/* Viewfinder corners */}
                                        <div
                                            aria-hidden
                                            className={`pointer-events-none absolute inset-6 md:inset-10 ${cameraOn ? "text-white" : "text-[#ee5b8c]"}`}
                                        >
                                            {[
                                                "top-0 left-0 rounded-tl-3xl border-t-4 border-l-4",
                                                "top-0 right-0 rounded-tr-3xl border-t-4 border-r-4",
                                                "bottom-0 left-0 rounded-bl-3xl border-b-4 border-l-4",
                                                "bottom-0 right-0 rounded-br-3xl border-r-4 border-b-4",
                                            ].map((c) => (
                                                <span
                                                    key={c}
                                                    className={`absolute size-10 border-current ${c}`}
                                                />
                                            ))}
                                        </div>

                                        {cameraOn ? (
                                            <div className="absolute inset-x-0 bottom-5 flex items-center justify-center gap-6">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setCameraOn(false)
                                                    }
                                                    aria-label="Close camera"
                                                    className="grid size-11 place-items-center rounded-full bg-black/40 text-white backdrop-blur"
                                                >
                                                    <X className="size-5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={capture}
                                                    aria-label="Capture photo"
                                                    className="grid size-18 place-items-center rounded-full border-4 border-white"
                                                >
                                                    <span className="size-14 rounded-full bg-[#ee5b8c]" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setFacing(
                                                            facing === "user"
                                                                ? "environment"
                                                                : "user",
                                                        )
                                                    }
                                                    aria-label="Flip camera"
                                                    className="grid size-11 place-items-center rounded-full bg-black/40 text-white backdrop-blur"
                                                >
                                                    <SwitchCamera className="size-5" />
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="absolute inset-0 grid place-content-center justify-items-center gap-3 p-12 text-center">
                                                <span className="grid size-20 place-items-center rounded-full bg-white text-[#ee5b8c] shadow-[0_14px_30px_rgba(170,130,230,0.35)] dark:bg-[#1f193b]">
                                                    <Camera className="size-8" />
                                                </span>
                                                <p className="text-lg font-extrabold">
                                                    Ready when your plate is
                                                </p>
                                                <p
                                                    className={`max-w-xs ${muted}`}
                                                >
                                                    Shoot from above in good
                                                    light, with all the food
                                                    inside the frame.
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={openCamera}
                                                    className={`${solid} mt-2 shadow-[0_8px_20px_rgba(238,91,140,0.35)]`}
                                                >
                                                    Open camera
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </section>

                                <div className="flex min-h-0 flex-col gap-4">
                                    <label className="flex min-h-40 flex-1 cursor-pointer flex-col items-center justify-center gap-2 rounded-[28px] border border-dashed border-[#c9c5d4] p-5 text-center hover:border-[#ee5b8c] dark:border-[#4a4178]">
                                        <span className="grid size-12 place-items-center rounded-full bg-[#fde6ef] text-[#ee5b8c]">
                                            <Upload className="size-5" />
                                        </span>
                                        <b className="text-sm">
                                            Upload a food photo
                                        </b>
                                        <span className={muted}>
                                            Drop a meal photo here or click to
                                            pick from your gallery.
                                        </span>
                                        {photoInput}
                                    </label>
                                    <section className={`${card} space-y-3`}>
                                        <h2 className="text-sm font-bold">
                                            Log this as
                                        </h2>
                                        {mealPicker}
                                    </section>
                                </div>
                            </div>
                        </>
                    )}

                    {(stage === "preview" || stage === "loading") && (
                        <section className={`${card} space-y-4`}>
                            {image && (
                                <img
                                    src={image}
                                    alt="Your meal"
                                    className={`max-h-[55svh] w-full rounded-3xl object-contain ${stage === "loading" ? "animate-pulse" : ""}`}
                                />
                            )}
                            {stage === "loading" ? (
                                <div role="status" className="space-y-3">
                                    <p className="flex items-center gap-2 text-sm font-bold">
                                        <Loader2 className="size-4 animate-spin" />
                                        {names.length
                                            ? "Estimating portions and nutrition"
                                            : "Looking for food"}
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {names.map((n) => (
                                            <span
                                                key={n}
                                                className={`flex items-center gap-1 rounded-full px-3 py-1 text-sm ${soft}`}
                                            >
                                                <Check className="size-3" /> {n}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <div
                                        className={`flex items-center gap-3 rounded-3xl p-3 ${soft}`}
                                    >
                                        <span className="grid size-9 place-items-center rounded-full bg-[#dcefe6] text-[#2f9e73]">
                                            <Check className="size-4" />
                                        </span>
                                        <p className="flex-1 text-sm font-bold">
                                            Photo ready
                                            <span
                                                className={`block font-normal ${muted}`}
                                            >
                                                Check that all the food is
                                                visible.
                                            </span>
                                        </p>
                                        <span className="text-xs font-bold text-[#ee5b8c]">
                                            {meal}
                                        </span>
                                    </div>
                                    <label className="block text-xs font-bold">
                                        Anything we should know? (optional)
                                        <input
                                            value={notes}
                                            onChange={(e) =>
                                                setNotes(e.target.value)
                                            }
                                            maxLength={300}
                                            placeholder="1.5 cups rice, chicken fried in 1 tsp oil"
                                            className={`mt-1 w-full rounded-full px-4 py-3 text-sm font-normal ${soft}`}
                                        />
                                    </label>
                                    <div className="flex gap-3">
                                        <button
                                            type="button"
                                            onClick={openCamera}
                                            className={outline}
                                        >
                                            Retake
                                        </button>
                                        <button
                                            type="button"
                                            onClick={analyze}
                                            className={`${solid} flex-1`}
                                        >
                                            <Sparkles className="size-4" />{" "}
                                            Analyze meal{" "}
                                            <ArrowRight className="size-4" />
                                        </button>
                                    </div>
                                </>
                            )}
                        </section>
                    )}

                    {stage === "result" && (
                        <div className="grid items-start gap-4 lg:grid-cols-[2fr_3fr]">
                            <section
                                className={`${card} space-y-3 lg:sticky lg:top-4`}
                            >
                                {image && (
                                    <img
                                        src={image}
                                        alt="Your meal"
                                        className="max-h-[42svh] w-full rounded-3xl object-cover"
                                    />
                                )}
                                <div className="rounded-3xl bg-[#e5b8f6] p-4 text-[#1f1a3d]">
                                    <p className="text-xs">
                                        Total energy, {meal}
                                    </p>
                                    <p className="text-3xl font-extrabold">
                                        {total("kcal")}{" "}
                                        <span className="text-sm">kcal</span>
                                    </p>
                                </div>
                                <div className="grid grid-cols-3 gap-2 text-center text-[#1f1a3d]">
                                    {(
                                        [
                                            [
                                                "protein",
                                                "Protein",
                                                "bg-[#f3e4fb]",
                                            ],
                                            ["carbs", "Carbs", "bg-[#ffeadb]"],
                                            ["fat", "Fat", "bg-[#fde6ef]"],
                                        ] as const
                                    ).map(([k, label, bg]) => (
                                        <p
                                            key={k}
                                            className={`rounded-2xl p-3 text-xs font-semibold ${bg}`}
                                        >
                                            {label}
                                            <b className="block text-xl">
                                                {total(k)}g
                                            </b>
                                        </p>
                                    ))}
                                </div>
                            </section>

                            <section className="min-w-0 space-y-3">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-lg font-extrabold">
                                        Detected items{" "}
                                        <span className={muted}>
                                            ({items.length})
                                        </span>
                                    </h2>
                                    <button
                                        type="button"
                                        onClick={addFood}
                                        disabled={adding}
                                        className="flex items-center gap-1 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#ee5b8c] disabled:opacity-50 dark:bg-[#262047]"
                                    >
                                        <Plus className="size-4" />{" "}
                                        {adding ? "Adding…" : "Add food"}
                                    </button>
                                </div>

                                {items.map((f, i) => (
                                    <article
                                        key={i}
                                        className={`${card} !rounded-3xl !p-4`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <h3 className="text-base font-extrabold">
                                                    {f.name}
                                                </h3>
                                                <span
                                                    className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${f.confidence < 60 ? "bg-[#ffeadb] text-[#b45309]" : "bg-[#dcefe6] text-[#1f7a55]"}`}
                                                >
                                                    {f.confidence < 60
                                                        ? "Please check this"
                                                        : `${Math.round(f.confidence)}% sure`}
                                                </span>
                                            </div>
                                            <p className="shrink-0 text-2xl font-extrabold">
                                                {Math.round(part(f, "kcal"))}{" "}
                                                <span className={muted}>
                                                    kcal
                                                </span>
                                            </p>
                                        </div>

                                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                            <p className="flex gap-3 text-sm">
                                                {(
                                                    [
                                                        [
                                                            "Protein",
                                                            "protein",
                                                            "bg-[#a98bd6]",
                                                        ],
                                                        [
                                                            "Carbs",
                                                            "carbs",
                                                            "bg-[#ff9f4d]",
                                                        ],
                                                        [
                                                            "Fat",
                                                            "fat",
                                                            "bg-[#ee5b8c]",
                                                        ],
                                                    ] as const
                                                ).map(([label, k, dot]) => (
                                                    <span
                                                        key={k}
                                                        className="flex items-center gap-1.5"
                                                    >
                                                        <i
                                                            className={`size-2 rounded-full ${dot}`}
                                                        />
                                                        {label}{" "}
                                                        <b>
                                                            {Math.round(
                                                                part(f, k),
                                                            )}
                                                            g
                                                        </b>
                                                    </span>
                                                ))}
                                            </p>
                                            <div className="ml-auto flex items-center gap-1">
                                                <div
                                                    className={`flex items-center rounded-full p-1 ${soft}`}
                                                >
                                                    <button
                                                        type="button"
                                                        aria-label={`Less ${f.name}`}
                                                        onClick={() =>
                                                            resize(i, -10)
                                                        }
                                                        className="grid size-8 place-items-center rounded-full bg-white dark:bg-[#262047]"
                                                    >
                                                        <Minus className="size-4" />
                                                    </button>
                                                    <b className="w-16 text-center text-sm">
                                                        {Math.round(f.grams)}g
                                                    </b>
                                                    <button
                                                        type="button"
                                                        aria-label={`More ${f.name}`}
                                                        onClick={() =>
                                                            resize(i, 10)
                                                        }
                                                        className="grid size-8 place-items-center rounded-full bg-white dark:bg-[#262047]"
                                                    >
                                                        <Plus className="size-4" />
                                                    </button>
                                                </div>
                                                <button
                                                    type="button"
                                                    aria-label={`Delete ${f.name}`}
                                                    onClick={() =>
                                                        setItems(
                                                            items.filter(
                                                                (_, x) =>
                                                                    x !== i,
                                                            ),
                                                        )
                                                    }
                                                    className="p-2 text-[#ee5b8c]"
                                                >
                                                    <Trash2 className="size-4" />
                                                </button>
                                            </div>
                                        </div>

                                        {f.basis && (
                                            <details
                                                className={`mt-3 border-t pt-2 ${line}`}
                                            >
                                                <summary
                                                    className={`cursor-pointer font-semibold ${muted}`}
                                                >
                                                    How this was estimated
                                                </summary>
                                                <p className="mt-2 text-sm leading-relaxed text-[#5f5a78] dark:text-[#cbc6e0]">
                                                    {f.basis}
                                                </p>
                                            </details>
                                        )}
                                    </article>
                                ))}

                                <div
                                    className={`${card} sticky bottom-24 space-y-3 !rounded-3xl !p-4 !shadow-[0_-4px_30px_rgba(60,40,90,0.14)] md:bottom-3`}
                                >
                                    {mealPicker}
                                    <div className="flex gap-3">
                                        <button
                                            type="button"
                                            onClick={addToDiary}
                                            disabled={saving || !items.length}
                                            className={`${solid} flex-1`}
                                        >
                                            {saving
                                                ? "Saving…"
                                                : `Add ${total("kcal")} kcal to diary`}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={restart}
                                            className={outline}
                                        >
                                            Scan another
                                        </button>
                                    </div>
                                </div>
                                <p className={`text-center ${muted}`}>
                                    AI estimates, for dietary reference only.
                                </p>
                            </section>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

Scanner.layout = {
    breadcrumbs: [{ title: "Scanner", href: scanner() }],
};
