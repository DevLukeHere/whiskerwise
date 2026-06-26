import type { ExpoConfig } from 'expo/config';

// Reversed iOS OAuth client id (com.googleusercontent.apps.XXXX). Set in .env.
const googleIosUrlScheme = process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME ?? '';

const plugins: NonNullable<ExpoConfig['plugins']> = [
  'expo-router',
  [
    'expo-splash-screen',
    {
      backgroundColor: '#208AEF',
      android: { image: './assets/images/splash-icon.png', imageWidth: 76 },
    },
  ],
  'expo-apple-authentication',
];

// The Google Sign-In plugin requires a non-empty iosUrlScheme at config time.
// Enable it only once EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME is set (after Google setup).
if (googleIosUrlScheme) {
  plugins.push(['@react-native-google-signin/google-signin', { iosUrlScheme: googleIosUrlScheme }]);
}

const config: ExpoConfig = {
  name: 'whiskerwise',
  slug: 'whiskerwise',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'whiskerwise',
  userInterfaceStyle: 'automatic',
  ios: {
    // NOTE: must match the App ID configured for Sign in with Apple + Google.
    bundleIdentifier: 'com.whiskerwise.app',
    icon: './assets/images/icon.png',
    usesAppleSignIn: true,
  },
  android: {
    package: 'com.whiskerwise.app',
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins,
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default config;
