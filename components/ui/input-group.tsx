'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

// ─── Root Container ───────────────────────────────────────────────────────────

export interface InputGroupProps extends React.HTMLAttributes<HTMLDivElement> {}

export function InputGroup({ className, children, ...props }: InputGroupProps) {
  return (
    <div
      className={cn(
        'relative flex flex-col rounded-xl border border-zinc-700 bg-zinc-900/80 overflow-hidden',
        'focus-within:border-violet-600 focus-within:ring-2 focus-within:ring-violet-600/20',
        'transition-all duration-150',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

// ─── Addon Bar (top or bottom) ────────────────────────────────────────────────

export interface InputGroupAddonProps extends React.HTMLAttributes<HTMLDivElement> {
  align?: 'block-start' | 'block-end';
}

export function InputGroupAddon({
  className,
  align = 'block-start',
  children,
  ...props
}: InputGroupAddonProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-1.5 px-3 py-2 bg-zinc-900 min-h-9.5',
        align === 'block-start' && 'order-first',
        align === 'block-end' && 'order-last',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

// ─── Text label inside addon ──────────────────────────────────────────────────

export interface InputGroupTextProps extends React.HTMLAttributes<HTMLSpanElement> {}

export function InputGroupText({ className, children, ...props }: InputGroupTextProps) {
  return (
    <span
      className={cn(
        'flex items-center gap-1.5 text-xs text-zinc-400 select-none font-medium',
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

// ─── Icon button inside addon ─────────────────────────────────────────────────

export interface InputGroupButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: 'sm' | 'icon-xs' | 'default';
  variant?: 'default' | 'ghost';
}

export function InputGroupButton({
  className,
  size = 'default',
  variant = 'ghost',
  children,
  ...props
}: InputGroupButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-all duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 disabled:pointer-events-none disabled:opacity-50',
        // Variants
        variant === 'ghost' &&
          'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800',
        variant === 'default' &&
          'bg-white text-zinc-900 hover:bg-zinc-100 shadow-sm',
        // Sizes
        size === 'default' && 'px-3 py-1.5 text-xs',
        size === 'sm' && 'px-2.5 py-1 text-xs',
        size === 'icon-xs' && 'w-6 h-6 p-0 text-xs',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

// ─── The actual textarea ──────────────────────────────────────────────────────

export interface InputGroupTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

export const InputGroupTextarea = React.forwardRef<
  HTMLTextAreaElement,
  InputGroupTextareaProps
>(({ className, ...props }, ref) => {
  return (
    <textarea
      ref={ref}
      className={cn(
        'order-2 w-full resize-none bg-transparent px-4 py-3',
        'text-sm text-zinc-200 placeholder:text-zinc-600',
        'focus:outline-none',
        'leading-relaxed',
        className
      )}
      {...props}
    />
  );
});
InputGroupTextarea.displayName = 'InputGroupTextarea';
