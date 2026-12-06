import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'app.dearyear.journal',
  appName: 'Dear Year',
  webDir: 'dist',
  backgroundColor: '#F3EDE2',
  android: { backgroundColor: '#F3EDE2' },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      launchAutoHide: true,
      backgroundColor: '#F3EDE2',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
    },
    LocalNotifications: { iconColor: '#C8432A' },
    SystemBars: { insetsHandling: 'css', initialViewportFitValueHint: 'cover' },
  },
}

export default config
