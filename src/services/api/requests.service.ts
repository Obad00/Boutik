import type { IRequestsService } from '../interfaces';
import { apiFetch } from './http';

class ApiRequestsService implements IRequestsService {
  async release(request_id: string): Promise<boolean> {
    const { released } = await apiFetch<{ released: boolean }>('/requests/release', { method: 'POST', body: { request_id } });
    return released;
  }
}

export const requestsService = new ApiRequestsService();
