import * as LocalAuthentication from 'expo-local-authentication';

export type BiometricSupport = 'ready' | 'not-enrolled' | 'unavailable';

export async function getBiometricSupport(): Promise<BiometricSupport> {
  if (!(await LocalAuthentication.hasHardwareAsync())) return 'unavailable';
  return (await LocalAuthentication.isEnrolledAsync()) ? 'ready' : 'not-enrolled';
}

/**
 * Shows the system prompt (BiometricPrompt on Android). The phone's own PIN is not accepted:
 * knowing how to unlock the phone must not be enough to open Nuvora.
 */
export async function askBiometrics(promptMessage: string) {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    cancelLabel: 'Usar PIN',
    fallbackLabel: '',
    disableDeviceFallback: true,
    requireConfirmation: false,
  });
  return result.success;
}
