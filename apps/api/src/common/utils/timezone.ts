import { ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';

/** True when the runtime's ICU data knows the IANA zone name. */
export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

@ValidatorConstraint({ name: 'isTimeZone', async: false })
export class IsTimeZoneConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' && value.length <= 64 && isValidTimeZone(value);
  }

  defaultMessage(): string {
    return 'timezone must be a valid IANA time zone such as "Europe/London"';
  }
}
