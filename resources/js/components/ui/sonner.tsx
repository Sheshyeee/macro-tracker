import { CircleCheck, CircleX, Info, TriangleAlert } from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import { useAppearance } from "@/hooks/use-appearance";
import { useFlashToast } from "@/hooks/use-flash-toast";

function Toaster({ ...props }: ToasterProps) {
    const { appearance } = useAppearance();

    useFlashToast();

    return (
        <Sonner
            theme={appearance}
            className="toaster group"
            position="top-center"
            icons={{
                success: <CircleCheck className="size-5 text-emerald-500" />,
                error: <CircleX className="size-5 text-[#ee5b8c]" />,
                warning: <TriangleAlert className="size-5 text-[#ff9f4d]" />,
                info: <Info className="size-5 text-[#a98bd6]" />,
            }}
            toastOptions={{
                classNames: {
                    toast: "!gap-3 !rounded-2xl !border-[#ece9f1] !bg-white !text-[#1f1a3d] !shadow-[0_10px_30px_rgba(60,40,90,0.14)] dark:!border-[#383060] dark:!bg-[#262047] dark:!text-[#f6f4ff]",
                    title: "!font-bold",
                    description: "!text-[#7d7994] dark:!text-[#a9a3c4]",
                },
            }}
            {...props}
        />
    );
}

export { Toaster };
