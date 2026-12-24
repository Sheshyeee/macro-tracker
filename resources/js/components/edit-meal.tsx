import { router } from "@inertiajs/react";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

type Item = {
    name: string;
    grams: number;
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
};
type Meal = { id: number; type: string; items: Item[] };

// "base" keeps the original values, so changing grams can rescale them
type Row = { name: string; grams: string; base: Item };

const toRow = (i: Item): Row => ({
    name: i.name,
    grams: String(Math.round(i.grams)),
    base: i,
});

const toItem = ({ name, grams, base }: Row): Item => {
    const ratio = base.grams ? Number(grams) / base.grams : 1;
    return {
        name,
        grams: Number(grams),
        kcal: base.kcal * ratio,
        protein: base.protein * ratio,
        carbs: base.carbs * ratio,
        fat: base.fat * ratio,
    };
};

export function EditMeal({
    meal,
    onClose,
}: {
    meal: Meal;
    onClose: () => void;
}) {
    const [type, setType] = useState(meal.type);
    const [rows, setRows] = useState(() => meal.items.map(toRow));
    const [typed, setTyped] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const change = (index: number, values: Partial<Row>) =>
        setRows((list) =>
            list.map((r, i) => (i === index ? { ...r, ...values } : r)),
        );

    const addFood = async () => {
        setBusy(true);
        setError("");
        try {
            const token = decodeURIComponent(
                document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? "",
            );
            const res = await fetch("/scanner/nutrition", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                    "X-XSRF-TOKEN": token,
                },
                body: JSON.stringify({ notes: typed.trim() }),
            });
            if (!res.ok) throw new Error();
            const data: { items: Item[] } = await res.json();
            if (!data.items.length) throw new Error();
            // The API gives values per 100 g, so convert them to this portion
            setRows((list) => [
                ...list,
                ...data.items.map((f) =>
                    toRow({
                        name: f.name,
                        grams: f.grams,
                        kcal: (f.kcal * f.grams) / 100,
                        protein: (f.protein * f.grams) / 100,
                        carbs: (f.carbs * f.grams) / 100,
                        fat: (f.fat * f.grams) / 100,
                    }),
                ),
            ]);
            setTyped("");
            toast.success("Food added to the list", {
                description: "Press Save changes to keep it.",
            });
        } catch {
            setError("Could not estimate that food. Please try again.");
            toast.error("Couldn't add that food", {
                description: "Please try again.",
            });
        }
        setBusy(false);
    };

    const save = () => {
        setBusy(true);
        router.put(
            `/diary/${meal.id}`,
            { type, items: rows.map(toItem) },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success("Entry updated");
                    onClose();
                },
                onError: (errors) => {
                    setError(Object.values(errors)[0]);
                    toast.error("Couldn't update the entry", {
                        description: Object.values(errors)[0],
                    });
                },
                onFinish: () => setBusy(false),
            },
        );
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Edit meal</DialogTitle>
                    <DialogDescription>
                        Change the meal, names or grams.
                    </DialogDescription>
                </DialogHeader>

                <select
                    aria-label="Meal"
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="rounded-md border bg-background p-2 text-sm"
                >
                    {["Breakfast", "Lunch", "Snacks", "Dinner"].map((m) => (
                        <option key={m}>{m}</option>
                    ))}
                </select>

                {rows.map((r, i) => (
                    <div key={i} className="flex items-center gap-2">
                        <Input
                            aria-label="Food name"
                            value={r.name}
                            maxLength={60}
                            onChange={(e) =>
                                change(i, { name: e.target.value })
                            }
                        />
                        <Input
                            aria-label="Grams"
                            type="number"
                            min={0}
                            max={5000}
                            value={r.grams}
                            onChange={(e) =>
                                change(i, { grams: e.target.value })
                            }
                            className="w-20"
                        />
                        <span className="w-16 text-right text-xs">
                            {Math.round(toItem(r).kcal)} kcal
                        </span>
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Remove ${r.name}`}
                            onClick={() =>
                                setRows(rows.filter((_, x) => x !== i))
                            }
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    </div>
                ))}

                <div className="flex gap-2">
                    <Input
                        aria-label="Add food"
                        placeholder="Add food, e.g. 1 boiled egg"
                        value={typed}
                        maxLength={300}
                        onChange={(e) => setTyped(e.target.value)}
                    />
                    <Button
                        variant="outline"
                        onClick={addFood}
                        disabled={busy || !typed.trim()}
                    >
                        Add
                    </Button>
                </div>

                <p className="text-xs text-muted-foreground">
                    Renaming a food does not change its calories. To replace a
                    food, remove it and add the new one.
                </p>
                {error && (
                    <p role="alert" className="text-sm text-red-600">
                        {error}
                    </p>
                )}

                <Button
                    onClick={save}
                    disabled={
                        busy ||
                        !rows.length ||
                        rows.some(
                            (r) => !r.name.trim() || !(Number(r.grams) > 0),
                        )
                    }
                >
                    {busy ? "Please wait…" : "Save changes"}
                </Button>
            </DialogContent>
        </Dialog>
    );
}
