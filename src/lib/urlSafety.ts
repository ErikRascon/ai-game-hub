export function isFirstPartyHostedPath(url: string): boolean {
  const cleaned = String(url || '').trim();
  return (
    cleaned.startsWith('/hosted-games/') &&
    !cleaned.includes('..') &&
    !/[\r\n]/.test(cleaned)
  );
}

export function sanitizeLaunchUrl(url: string): string {
  const cleaned = String(url || '').trim();
  if (!cleaned) return '#';

  if (cleaned.startsWith('/') && !cleaned.startsWith('//')) {
    return cleaned;
  }

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Reject malformed or dangerous schemes (javascript:, data:, etc.)
  }

  return '#';
}

export function getIframeSandboxPolicy(embedSrc: string): string {
  // Only first-party /hosted-games/ builds may access same-origin localStorage for high scores.
  if (isFirstPartyHostedPath(embedSrc)) {
    return 'allow-scripts allow-same-origin allow-pointer-lock';
  }
  return 'allow-scripts allow-pointer-lock';
}
