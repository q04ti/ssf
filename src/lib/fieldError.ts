/** aria attributes linking an input to its FieldError message. */
export function fieldErrorProps(id: string, message?: string | null) {
  return message
    ? ({ 'aria-invalid': true, 'aria-describedby': `${id}-error` } as const)
    : ({} as Record<string, never>);
}
