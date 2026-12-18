import type { CapacitorConfig } from '@capacitor/cli';

const ip = process.env['CBMS_TAILSCALE_IP'];
if (ip !== undefined) {
  const parts = ip.split('.').map(Number);
  if (
    parts.length !== 4 ||
    parts.join('.') !== ip ||
    parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255) ||
    parts[0] !== 100 ||
    parts[1] < 64 ||
    parts[1] > 127
  ) {
    throw new Error('CBMS_TAILSCALE_IP must be a Tailscale IPv4 address (100.64.0.0/10)');
  }
}

const config: CapacitorConfig = {
  appId: 'vn.id.nhhun2005',
  appName: 'CBMS',
  webDir: 'dist/cbms-mobile/browser',
  plugins: { SystemBars: { insetsHandling: 'native' } },
  // Use a separate port for bundled assets so API requests bypass the asset handler.
  server: { hostname: (ip ?? 'localhost') + ':4200', androidScheme: 'http' },
};

export default config;
