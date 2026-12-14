interface FieldErrorProps {
  /** Id of the input's field; the message element id is `${id}-error`. */
  id: string;
  message?: string | null;
}

/** Inline validation message shown directly under a field. Renders nothing without a message. */
export function FieldError({ id, message }: FieldErrorProps) {
  if (!message) return null;
  return (
    <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs font-medium text-ssf-danger">
      {message}
    </p>
  );
}
