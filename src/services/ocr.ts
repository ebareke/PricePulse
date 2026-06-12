/**
 * On-device OCR via Google ML Kit text recognition.
 *
 * ML Kit is a native module: it exists in dev/production builds but NOT in
 * Expo Go. We import lazily inside a try/catch so the rest of the app works
 * everywhere, and the UI can hide the scan flow when OCR is unavailable.
 * No image ever leaves the device.
 */

let available: boolean | null = null;

export function isOcrAvailable(): boolean {
  if (available === null) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const mod = require('@react-native-ml-kit/text-recognition');
      available = !!(mod?.default?.recognize);
    } catch {
      available = false;
    }
  }
  return available;
}

/** Run text recognition on a local image URI. Returns the raw text. */
export async function recognizeText(imageUri: string): Promise<string> {
  if (!isOcrAvailable()) {
    throw new Error('OCR_UNAVAILABLE');
  }
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const TextRecognition = require('@react-native-ml-kit/text-recognition').default;
  const result = await TextRecognition.recognize(imageUri);
  // Prefer block/line structure when present: receipts are line-oriented.
  if (result?.blocks?.length) {
    const lines: string[] = [];
    for (const block of result.blocks) {
      if (block.lines?.length) {
        for (const line of block.lines) lines.push(line.text);
      } else if (block.text) {
        lines.push(block.text);
      }
    }
    return lines.join('\n');
  }
  return result?.text ?? '';
}
