import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'vn.id.nhhun2005',
  appName: 'CBMS',
  webDir: 'dist/cbms-mobile/browser',
  plugins: { SystemBars: { insetsHandling: 'native' } },
  // Match the existing local Spring CORS origin. The UI itself is bundled in the APK.
  server: { hostname: 'localhost:4200', androidScheme: 'http' },
};

export default config;
