export type PinAction = "enable" | "change" | "disable";

export function getPinActionForToggle(currentlyEnabled: boolean, nextEnabled: boolean): PinAction | null {
  if (currentlyEnabled === nextEnabled) return null;
  return nextEnabled ? "enable" : "disable";
}

export function getPinStepAfterCurrentVerification(action: PinAction): "disable" | "new" {
  return action === "disable" ? "disable" : "new";
}

export function isValidPinPair(pin: string, confirmation: string): boolean {
  return /^\d{6}$/.test(pin) && pin === confirmation;
}