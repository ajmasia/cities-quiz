interface Props {
  label: string;
  isOn: boolean;
  onToggle: () => void;
}

export function SoundButton({ label, isOn, onToggle }: Props) {
  return (
    <button
      type="button"
      className="icon-button"
      aria-label={label}
      aria-pressed={isOn}
      onClick={onToggle}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path className="icon-filled" d="M3 9v6h4l5 4V5L7 9Z" />
        <path d={isOn ? "M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" : "m16 9 6 6m0-6-6 6"} />
      </svg>
    </button>
  );
}
