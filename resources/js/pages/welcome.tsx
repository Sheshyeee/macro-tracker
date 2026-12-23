import { Head, Link, usePage } from "@inertiajs/react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { dashboard, login, register } from "@/routes";

const appName = "My System";

export default function Welcome() {
    const { auth } = usePage().props;

    return (
        <>
            <Head title="Welcome" />
            <div className="flex min-h-svh flex-col bg-background font-sans text-foreground">
                <header className="mx-auto flex w-full max-w-5xl items-center justify-between p-4">
                    <span className="text-lg font-semibold tracking-tight">
                        {appName}
                    </span>
                    {!auth.user && (
                        <Button variant="ghost" asChild>
                            <Link href={register()}>Sign up</Link>
                        </Button>
                    )}
                </header>

                <main className="flex flex-1 flex-col items-center justify-center px-6 pb-24 text-center">
                    <h1 className="max-w-xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
                        Welcome to {appName}
                    </h1>
                    <p className="mt-4 mb-8 text-muted-foreground">
                        Log in to continue to your account.
                    </p>

                    {auth.user ? (
                        <Button
                            size="lg"
                            className="rounded-full px-10"
                            asChild
                        >
                            <Link href={dashboard()}>Go to dashboard</Link>
                        </Button>
                    ) : (
                        <Dialog>
                            <DialogTrigger asChild>
                                <Button
                                    size="lg"
                                    className="rounded-full px-10"
                                >
                                    Log in
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="rounded-2xl p-8 font-sans sm:max-w-sm">
                                <DialogHeader className="items-center text-center sm:text-center">
                                    <DialogTitle className="text-2xl tracking-tight">
                                        Log in
                                    </DialogTitle>
                                    <DialogDescription>
                                        Choose how you want to continue.
                                    </DialogDescription>
                                </DialogHeader>

                                <Button size="lg" className="w-full" asChild>
                                    <a href="/auth/google/redirect">
                                        Continue with Google
                                    </a>
                                </Button>

                                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                    <Separator className="flex-1" />
                                    or
                                    <Separator className="flex-1" />
                                </div>

                                <Button
                                    size="lg"
                                    variant="outline"
                                    className="w-full"
                                    asChild
                                >
                                    <Link href={login()}>
                                        Log in with email
                                    </Link>
                                </Button>
                            </DialogContent>
                        </Dialog>
                    )}
                </main>
            </div>
        </>
    );
}
