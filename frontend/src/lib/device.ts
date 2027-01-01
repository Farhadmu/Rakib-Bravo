export function getClientDeviceInfo(): { deviceId: string; deviceName: string } {
  if (typeof window === 'undefined') {
    return { deviceId: 'ssr-client', deviceName: 'Server Render' };
  }

  let deviceId = '';
  try {
    deviceId = localStorage.getItem('bravo_device_id') || '';
    if (!deviceId) {
      deviceId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem('bravo_device_id', deviceId);
    }
  } catch {
    deviceId = `ephemeral-${Date.now()}`;
  }

  const ua = navigator.userAgent || '';
  let browser = 'Browser';
  if (ua.includes('Edg/')) browser = 'Microsoft Edge';
  else if (ua.includes('Chrome/') && !ua.includes('Edg/')) browser = 'Chrome';
  else if (ua.includes('Firefox/')) browser = 'Firefox';
  else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Safari';

  let os = 'Device';
  if (/iPhone/i.test(ua)) os = 'iPhone';
  else if (/iPad/i.test(ua)) os = 'iPad';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac OS X/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  return {
    deviceId,
    deviceName: `${browser} on ${os}`,
  };
}
