import { router } from "@inertiajs/react";
import { useEffect, useRef, useState } from "react";

type Visit = {
    url: URL;
    method: "get" | "post" | "put" | "patch" | "delete";
    data: any;
    prefetch: boolean;
};

export function useUnsavedWarning(dirty: boolean) {
    const [pending, setPending] = useState<Visit | null>(null);
    const allow = useRef(false);

    useEffect(() => {
        if (!dirty) return;
        // Refresh and tab close can only show the browser's own popup
        const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener("beforeunload", onUnload);

        const off = router.on("before", (e) => {
            const visit = e.detail.visit as Visit;
            if (allow.current || visit.prefetch || visit.method === "put")
                return true;
            setPending(visit);
            return false; // hold the navigation until the user chooses
        });

        return () => {
            window.removeEventListener("beforeunload", onUnload);
            off();
        };
    }, [dirty]);

    // Continue to wherever the user was going
    const leave = (visit: Visit) => {
        allow.current = true;
        setPending(null);
        router.visit(visit.url, { method: visit.method, data: visit.data });
    };

    return { pending, leave, stay: () => setPending(null) };
}
