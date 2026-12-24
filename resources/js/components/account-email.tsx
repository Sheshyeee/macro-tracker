import { useForm, usePage } from "@inertiajs/react";
import type { FormEvent } from "react";
import { toast } from "sonner";
import InputError from "@/components/input-error";

export default function AccountEmail() {
    const { user } = usePage().props.auth;
    const form = useForm({ email: user.email });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({ ...data, name: user.name }));
        form.patch("/settings/profile", {
            preserveScroll: true,
            onSuccess: () =>
                toast.success("Email updated", {
                    description: "Check your new address to verify it.",
                }),
            onError: (errors) =>
                toast.error("Couldn't update your email", {
                    description: Object.values(errors)[0],
                }),
        });
    };

    return (
        <form
            onSubmit={submit}
            className="space-y-4 rounded-2xl border border-[#eadfbd] bg-white p-5 shadow-sm"
        >
            <h2 className="font-bold">Email address</h2>
            <p className="text-sm">
                If you change it, you need to verify the new address before you
                can continue.
            </p>
            <input
                type="email"
                required
                aria-label="Email address"
                autoComplete="email"
                value={form.data.email}
                onChange={(e) => form.setData("email", e.target.value)}
                className="w-full rounded-xl border border-[#eadfbd] bg-[#f5ecd3] px-3 py-2"
            />
            <InputError message={form.errors.email} />
            <button
                disabled={form.processing || form.data.email === user.email}
                className="w-full rounded-xl bg-[#520066] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
                Update email
            </button>
        </form>
    );
}
