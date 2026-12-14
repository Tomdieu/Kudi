import React, { useState } from 'react';
import { HapticStyle, triggerHaptic } from '../utils/haptics';

interface HapticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  haptic?: HapticStyle;
  showRipple?: boolean;
}

export const HapticButton: React.FC<HapticButtonProps> = ({
  haptic = 'light',
  showRipple = true,
  onClick,
  onPointerDown,
  className = '',
  children,
  disabled,
  type = 'button',
  ...rest
}) => {
  const [pulseKey, setPulseKey] = useState(0);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!disabled) {
      triggerHaptic(haptic);
      if (showRipple) {
        setPulseKey((k) => k + 1);
      }
    }
    onPointerDown?.(e);
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onPointerDown={handlePointerDown}
      onClick={onClick}
      className={`relative overflow-hidden select-none transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.95] disabled:active:scale-100 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70 ${className}`}
      {...rest}
    >
      {children}
      {showRipple && pulseKey > 0 && (
        <span
          key={pulseKey}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] border border-current animate-haptic-ring"
        />
      )}
    </button>
  );
};
