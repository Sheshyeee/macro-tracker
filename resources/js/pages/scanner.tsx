import { Head, router, usePage } from "@inertiajs/react";
import {
    Camera,
    Check,
    Loader2,
    Minus,
    Plus,
    Sparkles,
    Trash2,
    Upload,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { scanner } from "@/routes";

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
type Stage = "camera" | "preview" | "loading" | "result";

const meals = ["Breakfast", "Lunch", "Snacks", "Dinner"];
const mealTimes: Record<string, string> = {
    Breakfast: "08:00:00",
    Lunch: "12:00:00",
    Snacks: "15:00:00",
    Dinner: "19:00:00",
};

const mealNow = () => {
    const hour = new Date().getHours();
    return hour < 11
        ? "Breakfast"
        : hour < 15
          ? "Lunch"
          : hour < 17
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
    "rounded-2xl border border-[#eadfbd] bg-white p-4 text-[#2a0044] shadow-sm";
const solid =
    "flex items-center justify-center gap-2 rounded-xl bg-[#520066] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50";
const outline =
    "flex items-center justify-center gap-2 rounded-xl border border-[#eadfbd] px-5 py-3 text-sm font-semibold";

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
        const plain = text
            .replace(/<[^>]*>/g, " ")
            .replace(/\s+/g, " ")
            .trim();
        throw new Error(`Server error ${res.status}: ${plain.slice(0, 300)}`);
    }
    if (!res.ok) throw new Error(data.message ?? "Something went wrong.");
    return data;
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

export default function Scanner() {
    const video = useRef<HTMLVideoElement>(null);
    const [stage, setStage] = useState<Stage>("camera");
    const [cameraOn, setCameraOn] = useState(false);
    const [facing, setFacing] = useState<"environment" | "user">("environment");
    const [image, setImage] = useState("");
    const query = new URLSearchParams(usePage().url.split("?")[1]);
    const day = query.get("date") ?? localNow().slice(0, 10);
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

    useEffect(() => {
        if (stage !== "camera" || !cameraOn) return;
        let stream: MediaStream | undefined;
        let cancelled = false;
        const fail = (message: string) => {
            setError(message);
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
            .catch(() => {
                if (!cancelled)
                    fail(
                        "Could not open the camera. Allow camera access, or upload a photo.",
                    );
            });

        return () => {
            cancelled = true;
            stream?.getTracks().forEach((t) => t.stop());
        };
    }, [stage, cameraOn, facing]);

    const openCamera = () => {
        setError("");
        setCameraOn(true);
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

    const upload = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const bitmap = await createImageBitmap(file);
            preview(toJpeg(bitmap, bitmap.width, bitmap.height));
        } catch {
            setError("That image could not be read. Try a JPG or PNG.");
        }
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
        } catch (e) {
            setError((e as Error).message);
            setStage("preview");
        }
    };

    const estimateTyped = async () => {
        setImage("");
        setNames([]);
        setError("");
        setCameraOn(false);
        setStage("loading");
        try {
            const data = await post<{ items: Food[] }>("/scanner/nutrition", {
                notes: typed.trim(),
            });
            if (!data.items.length)
                throw new Error("No food found in what you typed.");
            setItems(data.items);
            setStage("result");
        } catch (e) {
            setError((e as Error).message);
            setStage("camera");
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
            setItems((list) => [...list, ...data.items]);
        } catch (e) {
            setError((e as Error).message);
        }
        setAdding(false);
    };

    const [saving, setSaving] = useState(false);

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
                onError: (errors) => setError(Object.values(errors)[0]),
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

    const total = (key: "kcal" | "protein" | "carbs" | "fat") =>
        Math.round(items.reduce((sum, f) => sum + (f[key] * f.grams) / 100, 0));

    const mealPicker = (
        <div className="flex flex-wrap gap-2">
            {meals.map((m) => (
                <button
                    key={m}
                    onClick={() => setMeal(m)}
                    aria-pressed={meal === m}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold ${meal === m ? "bg-[#8e2f7a] text-white" : "bg-[#f5ecd3] text-[#2a0044]"}`}
                >
                    {m}
                </button>
            ))}
        </div>
    );

    return (
        <>
            <Head title="Scanner" />
            <div className="min-h-full bg-[#faf6ea] p-4 text-[#2a0044]">
                <div
                    className={`mx-auto space-y-4 ${stage === "result" ? "max-w-5xl" : "max-w-2xl"}`}
                >
                    <h1 className="text-xl font-bold">Food scanner</h1>
                    <p className="text-sm">
                        Logging {meal.toLowerCase()} for{" "}
                        {new Date(`${day}T00:00:00`).toLocaleDateString(
                            "en-US",
                            { weekday: "long", month: "short", day: "numeric" },
                        )}
                    </p>
                    {error && (
                        <p
                            role="alert"
                            className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
                        >
                            {error}
                        </p>
                    )}

                    {stage === "camera" && (
                        <div className="overflow-hidden rounded-2xl bg-[#2a0044]">
                            <div className="relative aspect-[3/4] max-h-[60svh] w-full sm:aspect-[4/3]">
                                {cameraOn ? (
                                    <>
                                        <video
                                            ref={video}
                                            autoPlay
                                            playsInline
                                            muted
                                            className="h-full w-full object-cover"
                                        />
                                        <div className="pointer-events-none absolute inset-[18%]">
                                            {[
                                                "top-0 left-0 border-t-4 border-l-4",
                                                "top-0 right-0 border-t-4 border-r-4",
                                                "bottom-0 left-0 border-b-4 border-l-4",
                                                "bottom-0 right-0 border-b-4 border-r-4",
                                            ].map((c) => (
                                                <span
                                                    key={c}
                                                    className={`absolute size-8 border-white ${c}`}
                                                />
                                            ))}
                                        </div>
                                    </>
                                ) : (
                                    <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center text-white">
                                        <Camera className="size-10" />
                                        <p className="text-sm">
                                            Your camera is off.
                                        </p>
                                        <button
                                            onClick={openCamera}
                                            className={`${solid} !bg-[#8e2f7a]`}
                                        >
                                            Open camera
                                        </button>
                                    </div>
                                )}
                            </div>
                            <div className="space-y-3 p-4">
                                {mealPicker}
                                <div className="flex flex-wrap gap-2">
                                    <label
                                        className={`${solid} flex-1 cursor-pointer`}
                                    >
                                        <Upload className="size-4" /> Take or
                                        upload photo
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={upload}
                                            className="sr-only"
                                        />
                                    </label>
                                    {cameraOn && (
                                        <>
                                            <button
                                                onClick={() =>
                                                    setFacing(
                                                        facing === "user"
                                                            ? "environment"
                                                            : "user",
                                                    )
                                                }
                                                className={`${solid} !bg-white/15`}
                                            >
                                                Flip
                                            </button>
                                            <button
                                                onClick={() =>
                                                    setCameraOn(false)
                                                }
                                                className={`${solid} !bg-white/15`}
                                            >
                                                Close
                                            </button>
                                            <button
                                                onClick={capture}
                                                className={`${solid} w-full !bg-[#8e2f7a]`}
                                            >
                                                Capture
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {stage === "camera" && (
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                estimateTyped();
                            }}
                            className={`${card} space-y-3`}
                        >
                            <label className="block text-sm font-semibold">
                                No photo? Type what you ate
                                <input
                                    value={typed}
                                    onChange={(e) => setTyped(e.target.value)}
                                    maxLength={300}
                                    placeholder="2 eggs, 1 cup rice"
                                    className="mt-1 w-full rounded-xl border border-[#eadfbd] px-3 py-2 font-normal"
                                />
                            </label>
                            <button
                                disabled={!typed.trim()}
                                className={`${solid} w-full`}
                            >
                                Estimate
                            </button>
                        </form>
                    )}

                    {(stage === "preview" || stage === "loading") && (
                        <div className={`${card} space-y-4`}>
                            <div className="relative overflow-hidden rounded-xl">
                                {image && (
                                    <img
                                        src={image}
                                        alt="Your meal"
                                        className="w-full"
                                    />
                                )}
                                {image && stage === "loading" && (
                                    <div className="absolute inset-0 bg-[#2a0044]/30">
                                        <div className="absolute inset-x-0 h-1 animate-[scan_2s_ease-in-out_infinite_alternate] bg-white shadow-[0_0_20px_6px_#d65cbc] motion-reduce:hidden" />
                                        <style>
                                            {
                                                "@keyframes scan{from{top:0}to{top:99%}}"
                                            }
                                        </style>
                                    </div>
                                )}
                            </div>
                            {stage === "loading" ? (
                                <div role="status" className="space-y-3">
                                    <p className="flex items-center gap-2 text-sm font-semibold">
                                        <Loader2 className="size-4 animate-spin" />
                                        {names.length
                                            ? "Estimating portions and nutrition"
                                            : "Looking for food"}
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {names.map((n) => (
                                            <span
                                                key={n}
                                                className="flex items-center gap-1 rounded-full bg-[#f5ecd3] px-3 py-1 text-sm font-semibold"
                                            >
                                                <Check className="size-3" /> {n}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <label className="block text-sm font-semibold">
                                        Anything we should know? (optional)
                                        <input
                                            value={notes}
                                            onChange={(e) =>
                                                setNotes(e.target.value)
                                            }
                                            maxLength={300}
                                            placeholder="1.5 cups rice, chicken fried in 1 tsp oil"
                                            className="mt-1 w-full rounded-xl border border-[#eadfbd] px-3 py-2 font-normal"
                                        />
                                    </label>
                                    <div className="flex gap-3">
                                        <button
                                            onClick={() => setStage("camera")}
                                            className={outline}
                                        >
                                            Retake
                                        </button>
                                        <button
                                            onClick={analyze}
                                            className={`${solid} flex-1`}
                                        >
                                            <Sparkles className="size-4" />{" "}
                                            Analyze meal
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {stage === "result" && (
                        <div className="grid items-start gap-4 lg:grid-cols-[2fr_3fr]">
                            <div className={`${card} space-y-3`}>
                                {image && (
                                    <img
                                        src={image}
                                        alt="Your meal"
                                        className="rounded-xl"
                                    />
                                )}
                                <div className="rounded-xl bg-[#2a0044] p-4 text-white">
                                    <p className="text-xs">
                                        Total energy, {meal}
                                    </p>
                                    <p className="text-3xl font-bold">
                                        {total("kcal")}{" "}
                                        <span className="text-sm">kcal</span>
                                    </p>
                                </div>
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
                                                    {total(k)}g
                                                </p>
                                            </div>
                                        ),
                                    )}
                                </div>
                            </div>
                            <div className={`${card} space-y-3`}>
                                <div className="flex items-center justify-between">
                                    <h2 className="font-bold">
                                        Detected items
                                    </h2>
                                    <button
                                        onClick={addFood}
                                        disabled={adding}
                                        className={outline}
                                    >
                                        {adding ? "Adding…" : "Add food"}
                                    </button>
                                </div>
                                {items.map((f, i) => (
                                    <div
                                        key={i}
                                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f5ecd3] p-3"
                                    >
                                        <div>
                                            <p className="text-sm font-semibold">
                                                {f.name}{" "}
                                                <span className="text-xs font-normal">
                                                    {f.confidence < 60
                                                        ? "Please check this"
                                                        : `${Math.round(f.confidence)}% sure`}
                                                </span>
                                            </p>
                                            <p className="text-xs">
                                                {Math.round(
                                                    (f.kcal * f.grams) / 100,
                                                )}{" "}
                                                kcal, P{" "}
                                                {Math.round(
                                                    (f.protein * f.grams) / 100,
                                                )}
                                                g, C{" "}
                                                {Math.round(
                                                    (f.carbs * f.grams) / 100,
                                                )}
                                                g, F{" "}
                                                {Math.round(
                                                    (f.fat * f.grams) / 100,
                                                )}
                                                g
                                            </p>
                                            <p className="max-w-xs text-xs opacity-70">
                                                {f.basis}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2 text-sm font-semibold">
                                            <button
                                                aria-label={`Less ${f.name}`}
                                                onClick={() => resize(i, -10)}
                                                className="rounded-lg bg-white p-2"
                                            >
                                                <Minus className="size-3" />
                                            </button>
                                            {Math.round(f.grams)}g
                                            <button
                                                aria-label={`More ${f.name}`}
                                                onClick={() => resize(i, 10)}
                                                className="rounded-lg bg-white p-2"
                                            >
                                                <Plus className="size-3" />
                                            </button>
                                            <button
                                                aria-label={`Delete ${f.name}`}
                                                onClick={() =>
                                                    setItems(
                                                        items.filter(
                                                            (_, x) => x !== i,
                                                        ),
                                                    )
                                                }
                                                className="p-2"
                                            >
                                                <Trash2 className="size-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                                {mealPicker}
                                <div className="flex gap-3">
                                    <button
                                        onClick={addToDiary}
                                        disabled={saving || !items.length}
                                        className={`${solid} flex-1`}
                                    >
                                        {saving ? "Saving…" : "Add to diary"}
                                    </button>
                                    <button
                                        onClick={() => setStage("camera")}
                                        className={outline}
                                    >
                                        Scan another
                                    </button>
                                </div>
                                <p className="text-xs opacity-70">
                                    AI estimates, for dietary reference only.
                                </p>
                            </div>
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
