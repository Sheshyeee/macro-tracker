import { router } from "@inertiajs/react";
import { useEffect } from "react";
import { toast } from "sonner";
import type { FlashToast } from "@/types/ui";

export function useFlashToast(): void {
    useEffect(() => {
        const offFlash = router.on("flash", (event) => {
            const flash = (event as CustomEvent).detail?.flash;
            const data = flash?.toast as FlashToast | undefined;

            if (!data) {
                return;
            }

            toast[data.type](data.message);
        });

        // Server errors (500, 429, expired page) on any page
        const offHttp = router.on("httpException", () => {
            toast.error("Something went wrong", {
                id: "request-failed",
                description: "Please try again.",
            });
        });

        // No connection
        const offNetwork = router.on("networkError", () => {
            toast.error("Connection problem", {
                id: "request-failed",
                description: "Check your internet and try again.",
            });
        });

        return () => {
            offFlash();
            offHttp();
            offNetwork();
        };
    }, []);
}
