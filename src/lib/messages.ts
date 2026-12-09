/** Messages exchanged between content script, popup and background. */
export type Message =
  | { type: 'blockPageDetected'; pattern: string; hostname: string }
  | { type: 'getDetection'; tabId: number }
  | { type: 'openReport'; hostname: string; pattern?: string }
  | { type: 'settingsChanged' };

export interface DetectionRecord {
  hostname: string;
  pattern: string;
  at: number;
}
