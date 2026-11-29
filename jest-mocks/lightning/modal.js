// Minimal stand-in for lightning/modal (not stubbed by sfdx-lwc-jest).
// close(result) fires a "modalclose" event with detail { result } so tests can assert on it
// (wrapped because CustomEvent turns an undefined detail into null).
import { LightningElement } from "lwc";

export default class LightningModal extends LightningElement {
  static open = jest.fn();

  close(result) {
    this.dispatchEvent(new CustomEvent("modalclose", { detail: { result } }));
  }
}
