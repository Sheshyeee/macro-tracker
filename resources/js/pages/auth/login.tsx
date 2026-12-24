import { Form, Head } from "@inertiajs/react";
import InputError from "@/components/input-error";
import PasswordInput from "@/components/password-input";
import TextLink from "@/components/text-link";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { register } from "@/routes";
import { store } from "@/routes/login";
import { Lock, Mail } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { request } from "@/routes/password";

type Props = {
    status?: string;
    canResetPassword: boolean;
};

// Lets the login page greet this browser as a returning visitor
const remember = () => {
    try {
        localStorage.setItem("nourish-returning", "1");
    } catch {
        // Storage is blocked: nothing to remember
    }
};

export default function Login({ status, canResetPassword }: Props) {
    return (
        <>
            <Head title="Log in" />

            {status && (
                <p className="mb-4 rounded-2xl bg-green-50 p-3 text-center text-sm font-medium text-green-700 dark:bg-green-500/10 dark:text-green-300">
                    {status}
                </p>
            )}

            <a href="/auth/google/redirect" onClick={remember} className="flex h-12 w-full items-center justify-center gap-3 rounded-full border border-[#dadce0] bg-white text-sm font-semibold text-[#1f1f1f] shadow-sm transition hover:bg-[#f8f9fa] hover:shadow-md focus-visible:ring-2 focus-visible:ring-[#0b57d0] focus-visible:outline-none">
                <FcGoogle aria-hidden className="size-5" />
                Continue with Google
            </a>

            <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
                <Separator className="flex-1" />
                or use your email
                <Separator className="flex-1" />
            </div>

            <Form {...store.form()} onSuccess={remember} resetOnSuccess={["password"]} className="grid gap-3.5">
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-2">
                            <Label htmlFor="email">Email address</Label>
                            <div className="has-icon relative">
                                <Mail className="pointer-events-none absolute top-4 left-4 z-10 size-4 text-[#8b87a3]" />
                                <Input id="email" type="email" name="email" required autoFocus tabIndex={1} autoComplete="email" placeholder="email@example.com" />
                            </div>
                            <InputError message={errors.email} />
                        </div>

                        <div className="grid gap-2">
                            <div className="flex items-center justify-between gap-2">
                                <Label htmlFor="password">Password</Label>
                                {canResetPassword && (
                                    <TextLink href={request()} className="text-sm" tabIndex={5}>
                                        Forgot password?
                                    </TextLink>
                                )}
                            </div>
                            <div className="has-icon relative">
                                <Lock className="pointer-events-none absolute top-4 left-4 z-10 size-4 text-[#8b87a3]" />
                                <PasswordInput id="password" name="password" required tabIndex={2} autoComplete="current-password" placeholder="Password" />
                            </div>
                            <InputError message={errors.password} />
                        </div>

                        <div className="flex items-center gap-3">
                            <Checkbox id="remember" name="remember" tabIndex={3} />
                            <Label htmlFor="remember">Remember me</Label>
                        </div>

                        <Button type="submit" className="w-full" tabIndex={4} disabled={processing} data-test="login-button">
                            {processing && <Spinner />}
                            Log in
                        </Button>

                        <p className="text-center text-xs text-muted-foreground">
                            Signed up with Google? Use Continue with Google, or reset your password to create one.
                        </p>
                        <p className="text-center text-sm text-muted-foreground">
                            New to Nourish?{" "}
                            <TextLink href={register()} tabIndex={6} className="font-bold text-[#6557d6] dark:text-[#b4a9ff]">Create an account</TextLink>
                        </p>
                    </>
                )}
            </Form>
        </>
    );
}

Login.layout = {
    title: "Log in to Nourish",
    description: "Log in to see your meals, trends and goals.",
};