import { copyText } from './clipboard';

/** Web Share when available, otherwise copy to the clipboard. Returns how it was shared. */
export async function shareInvite(title: string, text: string, url: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (navigator.share) {
      await navigator.share({ title, text, url });
      return 'shared';
    }
  } catch {
    /* cancelled or unsupported → fall back */
  }
  return (await copyText(`${text} ${url}`)) ? 'copied' : 'failed';
}
