import { InMemoryStorageService } from '../src/storage/in-memory-storage.service';
import { ServiceRequest, User } from '../src/common/enums';

/**
 * Secondary fake storage implementation used to demonstrate replacing the
 * FIXFLOW_STORE token binding without editing any business-service code.
 * It records every write it receives, so a test can prove the real services
 * (AuthService, RequestsService) were given this provider instead of the default one.
 */
export class FakeAlternativeStorageService extends InMemoryStorageService {
  readonly calls: string[] = [];

  override async createUser(user: Omit<User, 'id' | 'createdAt'>): Promise<User> {
    this.calls.push(`createUser:${user.email}`);
    return super.createUser(user);
  }

  override async createRequest(
    request: Omit<ServiceRequest, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<ServiceRequest> {
    this.calls.push(`createRequest:${request.title}`);
    const created = await super.createRequest(request);
    // Mark with special marker to prove provider replacement
    (created as any).storageProvider = 'FakeAlternativeStorageService';
    return created;
  }
}
