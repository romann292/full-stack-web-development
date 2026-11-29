import { Module, Global } from '@nestjs/common';
import { FIXFLOW_STORE } from './storage.constants';
import { InMemoryStorageService } from './in-memory-storage.service';

@Global()
@Module({
  providers: [
    {
      provide: FIXFLOW_STORE,
      useClass: InMemoryStorageService,
    },
  ],
  exports: [FIXFLOW_STORE],
})
export class StorageModule {}

