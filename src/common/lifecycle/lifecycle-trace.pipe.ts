import { ArgumentMetadata, Injectable, PipeTransform } from '@nestjs/common';
import { traceStep } from './lifecycle-trace';

/**
 * Method-scoped pipe bound only to PATCH /api/requests/:id. It changes nothing;
 * it only records that an argument has already passed the global ValidationPipe
 * (pipe order: global -> controller -> method -> param). If the ValidationPipe
 * rejects the body, this pipe never sees it.
 */
@Injectable()
export class LifecycleTracePipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata) {
    if (metadata.type === 'param') {
      traceStep(
        `5. Pipes: route param '${metadata.data}' passed the global ValidationPipe; param-scoped ParseIntPipe converts it next`,
      );
    } else if (metadata.type === 'body') {
      traceStep('5. Pipes: body passed the global ValidationPipe (UpdateRequestDto transformed and validated)');
    }
    return value;
  }
}
