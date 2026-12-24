import { useForm, usePage } from "@inertiajs/react";
import { useState } from "react";
import { toast } from "sonner";
import Heading from "@/components/heading";
import InputError from "@/components/input-error";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function DeleteUser() {
    const { user } = usePage().props.auth;
    const [open, setOpen] = useState(false);
    const [sent, setSent] = useState(false);
    const send = useForm({});
    const confirm = useForm({ code: "" });

    const sendCode = () =>
        send.post("/settings/profile/delete-code", {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                setSent(true);
                toast.success("Code sent", {
                    description: `Check ${user.email}.`,
                });
            },
            onError: (errors) =>
                toast.error("Couldn't send the code", {
                    description: Object.values(errors)[0],
                }),
        });

    const change = (value: boolean) => {
        setOpen(value);

        if (!value) {
            setSent(false);
            confirm.reset();
            confirm.clearErrors();
        }
    };

    return (
        <div className="space-y-6">
            <Heading
                variant="small"
                title="Delete account"
                description="Delete your account and all of its data"
            />
            <div className="space-y-4 rounded-lg border border-red-100 bg-red-50 p-4">
                <p className="text-sm text-red-600">
                    Please proceed with caution, this cannot be undone.
                </p>

                <Dialog open={open} onOpenChange={change}>
                    <DialogTrigger asChild>
                        <Button
                            variant="destructive"
                            data-test="delete-user-button"
                        >
                            Delete account
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogTitle>Delete your account?</DialogTitle>
                        <DialogDescription>
                            {sent
                                ? `Enter the 6-digit code we sent to ${user.email}. It expires in 10 minutes.`
                                : `We will email a 6-digit code to ${user.email} to confirm it is you.`}
                        </DialogDescription>

                        <form
                            className="space-y-4"
                            onSubmit={(e) => {
                                e.preventDefault();

                                if (sent) {
                                    confirm.delete("/settings/profile", {
                                        preserveScroll: true,
                                        onSuccess: () =>
                                            toast.success("Account deleted"),
                                        onError: (errors) =>
                                            toast.error(
                                                "Couldn't delete your account",
                                                {
                                                    description:
                                                        Object.values(
                                                            errors,
                                                        )[0],
                                                },
                                            ),
                                    });
                                } else {
                                    sendCode();
                                }
                            }}
                        >
                            {sent && (
                                <div className="grid gap-2">
                                    <Label htmlFor="code" className="sr-only">
                                        Code
                                    </Label>
                                    <Input
                                        id="code"
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        maxLength={6}
                                        placeholder="6-digit code"
                                        value={confirm.data.code}
                                        onChange={(e) =>
                                            confirm.setData(
                                                "code",
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <InputError message={confirm.errors.code} />
                                </div>
                            )}
                            <DialogFooter className="gap-2">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={() => change(false)}
                                >
                                    Cancel
                                </Button>
                                {sent && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        disabled={send.processing}
                                        onClick={sendCode}
                                    >
                                        Resend code
                                    </Button>
                                )}
                                <Button
                                    type="submit"
                                    variant="destructive"
                                    disabled={
                                        send.processing || confirm.processing
                                    }
                                >
                                    {sent
                                        ? "Delete account"
                                        : "Email me a code"}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    );
}
