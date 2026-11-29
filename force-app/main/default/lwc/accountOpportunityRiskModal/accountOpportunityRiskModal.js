import { api } from "lwc";
import LightningModal from "lightning/modal";

/**
 * Asks for the at-risk reason. Closes with the picked picklist value, or with undefined on cancel.
 */
export default class AccountOpportunityRiskModal extends LightningModal {
  /** Picklist options: [{ label, value }] */
  @api options = [];
  /** Name of the Opportunity being flagged, shown in the body. */
  @api opportunityName;

  reason;

  handleReasonChange(event) {
    this.reason = event.detail.value;
  }

  handleCancel() {
    this.close(undefined);
  }

  handleSave() {
    if (!this.reason) {
      this.refs.reason.reportValidity();
      return;
    }
    this.close(this.reason);
  }
}
