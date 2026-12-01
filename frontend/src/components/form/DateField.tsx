import { useState } from 'react';
import { t } from '@/i18n';
import { toDayText, toIsoDay, typedDay } from '@/lib/dayInput';
import { TextField, type TextFieldProps } from './TextField';

export interface DateFieldProps extends Omit<
  TextFieldProps,
  'value' | 'onChange' | 'type' | 'min' | 'max' | 'defaultValue'
> {
  /** The ISO day (`YYYY-MM-DD`), or `''` while the field is empty or not a whole date yet. */
  value: string;
  onChange: (isoDay: string) => void;
}

/**
 * A date typed as `dd/mm/yyyy` in both languages, whatever the browser's own order. The form keeps an ISO day: `onChange`
 * gives one once the text is a real date, and `''` until then (so a required field reports it as missing).
 */
export function DateField({ value, onChange, hint, ...props }: DateFieldProps) {
  const [text, setText] = useState(() => toDayText(value));
  const [shown, setShown] = useState(value);
  // The form changed the day itself (opened on another record, cleared): show its day instead of what was typed.
  if (value !== shown) {
    setShown(value);
    if (value !== toIsoDay(text)) setText(toDayText(value));
  }
  return (
    <TextField
      {...props}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      maxLength={10}
      placeholder={t.form.datePlaceholder}
      hint={hint ?? t.form.dateHint}
      value={text}
      onChange={(event) => {
        const next = typedDay(event.target.value);
        const iso = toIsoDay(next);
        setText(next);
        setShown(iso);
        onChange(iso);
      }}
    />
  );
}
