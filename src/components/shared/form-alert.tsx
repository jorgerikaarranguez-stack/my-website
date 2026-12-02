import { WarningCircleIcon } from "@phosphor-icons/react/ssr";

/** Form-level error message (e.g. "Incorrect email or password."). */
export function FormAlert({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-md border border-destructive/20 bg-destructive-muted px-3 py-2.5 text-sm text-destructive"
    >
      <WarningCircleIcon className="mt-0.5 size-4 shrink-0" />
      <p>{message}</p>
    </div>
  );
}
