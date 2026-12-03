import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.assistivevision.companion',
  appName: 'Assistive Vision',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
