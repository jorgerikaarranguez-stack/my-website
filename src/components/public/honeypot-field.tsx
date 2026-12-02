import type { UseFormRegisterReturn } from "react-hook-form";

/**
 * Spam trap. Hidden from people and screen readers; bots that fill every
 * field reveal themselves. Not `display:none`, which some bots detect.
 */
export function HoneypotField({ registration }: { registration: UseFormRegisterReturn }) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        Website
        <input type="text" tabIndex={-1} autoComplete="off" {...registration} />
      </label>
    </div>
  );
}
