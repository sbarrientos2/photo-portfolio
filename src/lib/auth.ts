import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { createHash, timingSafeEqual } from 'crypto';

function safeEqual(a: string, b: string) {
  // Hash first so lengths match and comparison time doesn't leak the password.
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      name: 'Password',
      credentials: {
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const adminPassword = process.env.ADMIN_PASSWORD;
        if (!adminPassword) {
          console.error('ADMIN_PASSWORD not set');
          return null;
        }
        const password = typeof credentials?.password === 'string' ? credentials.password : '';
        if (password && safeEqual(password, adminPassword)) {
          return { id: '1', name: 'Admin' };
        }
        return null;
      },
    }),
  ],
  pages: {
    signIn: '/admin/login',
  },
});
