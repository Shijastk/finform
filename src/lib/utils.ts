type ClassValue = string | Record<string, boolean | undefined | null> | ClassValue[] | undefined | null | false;

/**
 * Combines class values conditionally.
 * Lightweight stand-in for the shadcn `cn` helper (clsx + tailwind-merge)
 * until those optional utilities are added to the project.
 */
export function cn(...inputs: ClassValue[]): string {
  const classes: string[] = [];
  for (const input of inputs) {
    if (!input) continue;
    if (typeof input === "string") {
      classes.push(input);
    } else if (Array.isArray(input)) {
      classes.push(cn(...input));
    } else if (typeof input === "object") {
      for (const [key, value] of Object.entries(input)) {
        if (value) classes.push(key);
      }
    }
  }
  return classes.join(" ");
}
