'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

// ─── Root Container ───────────────────────────────────────────────────────────

export interface InputGroupProps extends React.HTMLAttributes<HTMLDivElement> {}

export function InputGroup({ className, children, ...props }: InputGroupProps) {
  return (
    <div
      className={cn(
        'relative flex flex-col rounded-2xl border border-zinc-200 bg-white overflow-hidden',
        'focus-within:border-[#7393b3] focus-within:ring-2 focus-within:ring-[#7393b3]/20',
        'transition-all duration-150 shadow-sm',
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
        'flex items-center gap-1.5 px-3.5 py-2.5 bg-zinc-50 min-h-9.5',
        align === 'block-start' && 'order-first border-b border-zinc-150',
        align === 'block-end' && 'order-last border-t border-zinc-150',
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
        'flex items-center gap-1.5 text-xs text-zinc-500 select-none font-semibold uppercase tracking-wider',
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
        'inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-all duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7393b3] disabled:pointer-events-none disabled:opacity-50',
        // Variants
        variant === 'ghost' &&
          'text-zinc-500 hover:text-zinc-800 hover:bg-zinc-200/50',
        variant === 'default' &&
          'bg-zinc-900 text-white hover:bg-zinc-850 shadow-sm',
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
        'order-2 w-full resize-none bg-white px-4 py-3.5',
        'text-sm text-zinc-800 placeholder:text-zinc-400',
        'focus:outline-none',
        'leading-relaxed',
        className
      )}
      {...props}
    />
  );
});
InputGroupTextarea.displayName = 'InputGroupTextarea';
