'use client';

import React from 'react';
import { Input, type InputProps } from '@/components/ui/input';

export type PhoneNumberInputProps = Omit<InputProps, 'type' | 'inputMode'>;

/**
 * Shared phone number input that strips non-digit characters (preserving a
 * single leading `+`) so text input is blocked while keeping react-hook-form
 * change events in sync.
 */
export const PhoneNumberInput = React.forwardRef<HTMLInputElement, PhoneNumberInputProps>(
  (
    {
      label = 'Phone Number',
      placeholder = '+2519...',
      hint = 'Optional. Valid formats: +2519..., +2517..., 09..., or 07...',
      maxLength = 13,
      onChange,
      ...props
    },
    ref
  ) => {
    return (
      <Input
        ref={ref}
        label={label}
        type="tel"
        inputMode="tel"
        maxLength={maxLength}
        placeholder={placeholder}
        hint={hint}
        onChange={(e) => {
          const raw = e.target.value;
          const sanitized = raw.startsWith('+')
            ? '+' + raw.slice(1).replace(/\D/g, '')
            : raw.replace(/\D/g, '');
          e.target.value = sanitized;
          onChange?.(e);
        }}
        {...props}
      />
    );
  }
);

PhoneNumberInput.displayName = 'PhoneNumberInput';
