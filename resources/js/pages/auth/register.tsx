import { Form, Head } from "@inertiajs/react";
import InputError from "@/components/input-error";
import PasswordInput from "@/components/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { login } from "@/routes";
import { store } from "@/routes/register";
import TextLink from "@/components/text-link";
import { Check, Lock, Mail, User } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { useState } from "react";

type Props = {
    passwordRules: string;
};

// Lets the login page greet this browser as a returning visitor
const remember = () => {
    try {
        localStorage.setItem("nourish-returning", "1");
    } catch {
        // Storage is blocked: nothing to remember
    }
};

export default function Register({ passwordRules }: Props) {
    const [password, setPassword] = useState("");
    // A guide only: the server still enforces the real password rules
    const checks = [
        ["8+ characters", password.length >= 8],
        ["A letter", /[a-z]/i.test(password)],
        ["A number", /\d/.test(password)],
    ] as const;

    return (
        <>
            <Head title="Register" />

            <a
                href="/auth/google/redirect"
                onClick={remember}
                className="flex h-12 w-full items-center justify-center gap-3 rounded-full border border-[#dadce0] bg-white text-sm font-semibold text-[#1f1f1f] shadow-sm transition hover:bg-[#f8f9fa] hover:shadow-md focus-visible:ring-2 focus-visible:ring-[#0b57d0] focus-visible:outline-none"
            >
                <FcGoogle aria-hidden className="size-5" />
                Continue with Google
            </a>

            <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
                <Separator className="flex-1" />
                or use your email
                <Separator className="flex-1" />
            </div>

            <Form
                {...store.form()}
                onSuccess={remember}
                resetOnSuccess={["password", "password_confirmation"]}
                disableWhileProcessing
                className="grid gap-3.5"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-2">
                            <Label htmlFor="name">Name</Label>
                            <div className="has-icon relative">
                                <User className="pointer-events-none absolute top-4 left-4 z-10 size-4 text-[#8b87a3]" />
                                <Input
                                    id="name"
                                    type="text"
                                    name="name"
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="name"
                                    placeholder="Full name"
                                />
                            </div>
                            <InputError message={errors.name} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="email">Email address</Label>
                            <div className="has-icon relative">
                                <Mail className="pointer-events-none absolute top-4 left-4 z-10 size-4 text-[#8b87a3]" />
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    required
                                    tabIndex={2}
                                    autoComplete="email"
                                    placeholder="email@example.com"
                                />
                            </div>
                            <InputError message={errors.email} />
                        </div>

                        <div className="grid gap-3.5">
                            <div className="grid content-start gap-2">
                                <Label htmlFor="password">Password</Label>
                                <div className="has-icon relative">
                                    <Lock className="pointer-events-none absolute top-4 left-4 z-10 size-4 text-[#8b87a3]" />
                                    <PasswordInput
                                        id="password"
                                        onChange={(e) =>
                                            setPassword(e.target.value)
                                        }
                                        name="password"
                                        required
                                        tabIndex={3}
                                        autoComplete="new-password"
                                        placeholder="Password"
                                        passwordrules={passwordRules}
                                    />
                                </div>
                                <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                                    {checks.map(([label, met]) => (
                                        <li
                                            key={label}
                                            className={`flex items-center gap-1 ${met ? "font-bold text-green-700 dark:text-green-300" : "text-muted-foreground"}`}
                                        >
                                            <Check className="size-3.5" />{" "}
                                            {label}
                                        </li>
                                    ))}
                                </ul>
                                <InputError message={errors.password} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="password_confirmation">
                                    Confirm password
                                </Label>
                                <div className="has-icon relative">
                                    <Lock className="pointer-events-none absolute top-4 left-4 z-10 size-4 text-[#8b87a3]" />
                                    <PasswordInput
                                        id="password_confirmation"
                                        name="password_confirmation"
                                        required
                                        tabIndex={4}
                                        autoComplete="new-password"
                                        placeholder="Confirm password"
                                        passwordrules={passwordRules}
                                    />
                                </div>
                                <InputError
                                    message={errors.password_confirmation}
                                />
                            </div>
                        </div>

                        <Button
                            type="submit"
                            className="mt-1 w-full"
                            tabIndex={5}
                            data-test="register-user-button"
                        >
                            {processing && <Spinner />}
                            Create account
                        </Button>
                        <p className="text-center text-sm text-muted-foreground">
                            Already have an account?{" "}
                            <TextLink
                                href={login()}
                                tabIndex={6}
                                className="font-bold text-[#6557d6] dark:text-[#b4a9ff]"
                            >
                                Log in
                            </TextLink>
                        </p>
                    </>
                )}
            </Form>
        </>
    );
}

Register.layout = {
    title: "Create your account",
    description: "Start tracking your meals with Nourish",
};
