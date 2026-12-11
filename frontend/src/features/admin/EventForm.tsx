import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { ApiError } from '@/lib/api/client';
import { type EventInput, type EventItem } from '@/lib/api/types';
import { messageOf } from '@/lib/errors';
import { toLocalInput } from './event-form-values';

const schema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9][A-Za-z0-9-]{2,31}$/, '3–32 letters, digits or hyphens'),
  name: z.string().trim().min(1, 'Name is required').max(200),
  description: z.string().trim().max(5000),
  venue: z.string().trim().min(1, 'Venue is required').max(200),
  category: z.string().trim().min(1, 'Category is required').max(60),
  startsAt: z
    .string()
    .min(1, 'Start time is required')
    .refine((v) => new Date(v).getTime() > Date.now(), 'Must be in the future'),
  price: z.coerce
    .number({ invalid_type_error: 'Enter a price' })
    .min(0, 'Cannot be negative')
    .max(1_000_000),
  totalSeats: z.coerce
    .number({ invalid_type_error: 'Enter a seat count' })
    .int('Whole seats only')
    .min(0, 'Cannot be negative')
    .max(1_000_000),
});

type FormValues = z.infer<typeof schema>;

/** API field → form field, for mapping server-side validation errors. */
const FIELD_OF: Record<string, keyof FormValues> = { priceCents: 'price' };
/** Business errors that belong next to a specific field. */
const CODE_FIELD: Record<string, keyof FormValues> = {
  EVENT_CODE_TAKEN: 'code',
  SEATS_BELOW_SOLD: 'totalSeats',
};

function toInput(values: FormValues): EventInput {
  return {
    code: values.code.toUpperCase(),
    name: values.name,
    description: values.description,
    venue: values.venue,
    category: values.category.toLowerCase(),
    startsAt: new Date(values.startsAt).toISOString(),
    priceCents: Math.round(values.price * 100),
    totalSeats: values.totalSeats,
  };
}

export function EventForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: EventItem;
  submitLabel: string;
  onSubmit: (input: EventInput) => Promise<void>;
  onCancel: () => void;
}) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: initial
      ? {
          code: initial.code,
          name: initial.name,
          description: initial.description,
          venue: initial.venue,
          category: initial.category,
          startsAt: toLocalInput(initial.startsAt),
          price: initial.priceCents / 100,
          totalSeats: initial.totalSeats,
        }
      : {
          code: '',
          name: '',
          description: '',
          venue: '',
          category: '',
          startsAt: '',
          price: 0,
          totalSeats: 100,
        },
  });

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(toInput(values));
    } catch (error) {
      if (error instanceof ApiError) {
        const field = CODE_FIELD[error.code];
        if (field) return setError(field, { message: error.message });
        if (error.fieldErrors.length > 0) {
          for (const e of error.fieldErrors) {
            const name = FIELD_OF[e.field] ?? (e.field as keyof FormValues);
            setError(name, { message: e.messages[0] });
          }
          return;
        }
      }
      setError('root', { message: messageOf(error) });
    }
  });

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      {errors.root?.message && <Alert className="sm:col-span-2">{errors.root.message}</Alert>}
      <TextField
        label="Code"
        placeholder="JAZZ-2030"
        error={errors.code?.message}
        {...register('code')}
      />
      <TextField
        label="Category"
        placeholder="music"
        error={errors.category?.message}
        {...register('category')}
      />
      <TextField
        label="Name"
        className="sm:col-span-2"
        error={errors.name?.message}
        {...register('name')}
      />
      <TextField
        label="Venue"
        className="sm:col-span-2"
        error={errors.venue?.message}
        {...register('venue')}
      />
      <TextField
        label="Description"
        className="sm:col-span-2"
        error={errors.description?.message}
        {...register('description')}
      />
      <TextField
        label="Starts at"
        type="datetime-local"
        error={errors.startsAt?.message}
        {...register('startsAt')}
      />
      <TextField
        label="Price"
        type="number"
        step="0.01"
        min={0}
        inputMode="decimal"
        error={errors.price?.message}
        {...register('price')}
      />
      <TextField
        label="Total seats"
        type="number"
        step={1}
        min={0}
        inputMode="numeric"
        error={errors.totalSeats?.message}
        {...register('totalSeats')}
      />
      <div className="flex items-end justify-end gap-3 sm:col-span-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
