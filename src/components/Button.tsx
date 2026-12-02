import { forwardRef, type ButtonHTMLAttributes } from 'react';

type Variant = 'default' | 'primary' | 'gold' | 'red' | 'ghost';
const cls: Record<Variant, string> = { default: '', primary: 'p', gold: 'g', red: 'r', ghost: 'ghost' };
type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; full?: boolean; small?: boolean };

export const Button = forwardRef<HTMLButtonElement, Props>(function Button({ variant = 'default', full, small, className = '', ...rest }, ref) {
  return <button ref={ref} type="button" className={`btn ${cls[variant]} ${full ? 'full' : ''} ${small ? 'sm' : ''} ${className}`} {...rest} />;
});
