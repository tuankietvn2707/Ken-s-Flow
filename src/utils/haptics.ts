class HapticsManager {
  private enabled: boolean = true;

  constructor() {
    try {
      const stored = localStorage.getItem('haptics_enabled');
      if (stored !== null) {
        this.enabled = stored !== 'false';
      }
    } catch (e) {
      console.warn('LocalStorage not available for haptics settings', e);
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    try {
      localStorage.setItem('haptics_enabled', String(enabled));
    } catch (e) {
      console.error(e);
    }
  }

  /**
   * Triggers a subtle vibration pattern if supported
   */
  private vibrate(pattern: number | number[]) {
    if (!this.enabled) return;
    if (typeof window !== 'undefined' && 'navigator' in window && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch (e) {
        // Ignore vibration errors on unsupported or strict permissions devices
      }
    }
  }

  /**
   * Light impact - ideal for standard button clicks & toggles
   */
  impactLight() {
    this.vibrate(10);
  }

  /**
   * Very light tick - ideal for tab switching & smooth navigation
   */
  selectionChanged() {
    this.vibrate(7);
  }

  /**
   * Medium impact - for primary actions or modal popups
   */
  impactMedium() {
    this.vibrate(20);
  }

  /**
   * Heavy impact - for significant actions
   */
  impactHeavy() {
    this.vibrate(35);
  }

  /**
   * Success notification pattern
   */
  notificationSuccess() {
    this.vibrate([12, 40, 18]);
  }

  /**
   * Warning / Delete notification pattern
   */
  notificationWarning() {
    this.vibrate([25, 50, 25]);
  }

  /**
   * Error notification pattern
   */
  notificationError() {
    this.vibrate([30, 40, 30, 40, 30]);
  }
}

export const haptics = new HapticsManager();
