import type { CapacitorConfig } from '@capacitor/cli'

// Native Android and iOS shells around the same web build (see docs/MOBILE.md).
// appId is permanent once published to a store: change it before the first upload if you own a domain.
const config: CapacitorConfig = {
  appId: 'io.github.tansinhabib26.ttttaxi',
  appName: 'TTT TAXI',
  webDir: 'dist',
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: '#ffd400',
      showSpinner: false,
    },
    StatusBar: {
      backgroundColor: '#ffd400',
      style: 'LIGHT',
    },
  },
}

export default config
