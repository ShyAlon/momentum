import { ButtonHTMLAttributes } from 'react';

interface TooltipButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tooltip: string;
}

export const TooltipButton = ({ tooltip, className, children, ...props }: TooltipButtonProps) => (
  <button
    {...props}
    title={tooltip}
    data-tooltip={tooltip}
    className={`has-tooltip ${className || ''}`.trim()}
  >
    {children}
  </button>
);
