import { ArgumentMetadata, ValidationPipe } from '@nestjs/common';

/**
 * Global ValidationPipe (transform + whitelist + forbidNonWhitelisted) with one change:
 * route params are NOT converted here. With transform enabled, the stock ValidationPipe
 * turns a numeric route param into a number using `+value`, so malformed IDs such as
 * "1e1" or "0x10" would become 10 and 16 before ParseIntPipe sees them. Leaving the raw
 * string lets the param-scoped ParseIntPipe reject every malformed ID with 400.
 */
export class StrictValidationPipe extends ValidationPipe {
  protected transformPrimitive(value: any, metadata: ArgumentMetadata): any {
    if (metadata.type === 'param') {
      return value;
    }
    return super.transformPrimitive(value, metadata);
  }
}
