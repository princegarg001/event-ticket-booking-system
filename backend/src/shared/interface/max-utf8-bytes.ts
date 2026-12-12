import { buildMessage, ValidateBy, type ValidationOptions } from 'class-validator';

/**
 * Limits a string by its UTF-8 size, not its character count. Needed wherever a downstream
 * consumer counts bytes: bcrypt, for example, silently ignores everything after byte 72.
 */
export function MaxUtf8Bytes(max: number, options?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'maxUtf8Bytes',
      constraints: [max],
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && Buffer.byteLength(value, 'utf8') <= max,
        defaultMessage: buildMessage(
          (prefix) => `${prefix}$property must be at most $constraint1 bytes long`,
          options,
        ),
      },
    },
    options,
  );
}
