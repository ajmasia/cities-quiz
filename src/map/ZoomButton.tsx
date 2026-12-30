interface Props {
  label: string;
  sign: string;
  isAtLimit: boolean;
  onZoom: () => void;
}

/** At its limit it keeps the focus, which a button with `disabled` would lose. */
export function ZoomButton({ label, sign, isAtLimit, onZoom }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={isAtLimit}
      onClick={isAtLimit ? undefined : onZoom}
    >
      <span aria-hidden="true">{sign}</span>
    </button>
  );
}
