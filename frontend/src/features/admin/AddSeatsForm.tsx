import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { messageOf } from '@/lib/errors';

export function AddSeatsForm({
  onSubmit,
  onCancel,
}: {
  onSubmit: (count: number) => Promise<void>;
  onCancel: () => void;
}) {
  const [count, setCount] = useState('10');
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const value = Number(count);
  const valid = Number.isInteger(value) && value >= 1;

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid) return setError('Enter a whole number of at least 1');
        setPending(true);
        try {
          await onSubmit(value);
        } catch (err) {
          setError(messageOf(err));
        } finally {
          setPending(false);
        }
      }}
    >
      {error && <Alert>{error}</Alert>}
      <TextField
        label="Seats to add"
        type="number"
        min={1}
        step={1}
        inputMode="numeric"
        value={count}
        onChange={(e) => setCount(e.target.value)}
      />
      <div className="flex justify-end gap-3">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={pending}>
          Add seats
        </Button>
      </div>
    </form>
  );
}
