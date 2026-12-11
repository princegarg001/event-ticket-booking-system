import { useEffect, useRef, useState } from 'react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { TextField, type TextFieldProps } from './TextField';

/** A text field that reports changes only after typing pauses, and follows external resets. */
export function DebouncedTextField({
  value,
  onDebouncedChange,
  delayMs = 300,
  ...rest
}: Omit<TextFieldProps, 'value' | 'onChange'> & {
  value: string;
  onDebouncedChange: (value: string) => void;
  delayMs?: number;
}) {
  const [draft, setDraft] = useState(value);
  const debounced = useDebouncedValue(draft, delayMs);
  const report = useRef(onDebouncedChange);
  report.current = onDebouncedChange;

  useEffect(() => {
    if (debounced !== value) report.current(debounced);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to the user's typing
  }, [debounced]);
  useEffect(() => setDraft(value), [value]);

  return <TextField {...rest} value={draft} onChange={(e) => setDraft(e.target.value)} />;
}
