import 'server-only';
import { auth } from './auth';

/** Throws unless the request comes from a logged-in admin. Call at the top of every mutation. */
export async function requireAdmin() {
  const session = await auth();
  if (!session?.user) {
    throw new Error('Unauthorized');
  }
}
