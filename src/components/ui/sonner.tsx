import { Toaster as Sonner, toast } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

// The site is a single warm paper theme, so toasts are always light.
const Toaster = ({ ...props }: ToasterProps) => (
  <Sonner
    theme="light"
    className="toaster group"
    toastOptions={{
      classNames: {
        toast:
          "group toast group-[.toaster]:rounded-[18px] group-[.toaster]:border-[1.5px] group-[.toaster]:border-dashed group-[.toaster]:border-ink/40 group-[.toaster]:bg-paper-light group-[.toaster]:font-sans group-[.toaster]:text-[15px] group-[.toaster]:text-ink group-[.toaster]:shadow-[0_14px_30px_-16px_hsl(22_40%_15%/0.45)]",
        title: "group-[.toast]:font-semibold",
        description: "group-[.toast]:text-ink/75",
        actionButton:
          "group-[.toast]:!rounded-full group-[.toast]:!bg-indigo group-[.toast]:!px-3 group-[.toast]:!py-4 group-[.toast]:!text-[14px] group-[.toast]:!font-semibold group-[.toast]:!text-[hsl(var(--paper-light))]",
        cancelButton: "group-[.toast]:bg-paper-deep group-[.toast]:text-ink",
      },
    }}
    {...props}
  />
);

export { Toaster, toast };
