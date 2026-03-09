import { AxiosError } from 'axios';

export function parseError(e: unknown): string {
  if (e instanceof AxiosError) {
    if (e.response?.data?.message) {
      return e.response.data.message;
    }
    if (e.response?.status) {
      return 'HTTP ' + e.response.status;
    }
  }
  if (e instanceof Error) {
    return e.message;
  }
  return String(e);
}
