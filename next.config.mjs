/** @type {import('next').NextConfig} */
const security = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=(self)' },
  { key: 'Content-Security-Policy', value: "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === 'production' ? '' : " 'unsafe-eval'") + "; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'" },
];
export default {
  poweredByHeader: false,
  serverExternalPackages: ['pg', 'bcryptjs', 'pdfkit'],
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
  async headers() { return [{ source: '/:path*', headers: security }]; },
};
