import type { IRequestsService } from '../interfaces';
import { doneRequests } from './db';

class MockRequestsService implements IRequestsService {
  async release(request_id: string): Promise<boolean> {
    return !doneRequests.has(request_id);
  }
}

export const requestsService = new MockRequestsService();
