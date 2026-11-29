import { LightningElement, api, wire } from "lwc";
import { NavigationMixin } from "lightning/navigation";
import { refreshApex } from "@salesforce/apex";
import { updateRecord } from "lightning/uiRecordApi";
import { getObjectInfo, getPicklistValues } from "lightning/uiObjectInfoApi";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import getOpenOpportunities from "@salesforce/apex/AccountOpportunitiesController.getOpenOpportunities";
import OPPORTUNITY_OBJECT from "@salesforce/schema/Opportunity";
import AT_RISK_FIELD from "@salesforce/schema/Opportunity.At_Risk__c";
import AT_RISK_REASON_FIELD from "@salesforce/schema/Opportunity.At_Risk_Reason__c";
import RiskModal from "c/accountOpportunityRiskModal";

const ACTION_VIEW = "view";
const ACTION_FLAG = "flag";
const ACTION_CLEAR = "clear_flag";
const REASONS_UNAVAILABLE =
  "The at-risk reasons could not be loaded. Reload the page and try again.";

function getRowActions(row, doneCallback) {
  doneCallback(
    row.At_Risk__c
      ? [{ label: "Clear flag", name: ACTION_CLEAR }]
      : [{ label: "Flag at risk", name: ACTION_FLAG }]
  );
}

const ACTION_COLUMN = {
  type: "action",
  typeAttributes: { rowActions: getRowActions }
};

// Name opens the record through NavigationMixin (console apps open a subtab), not a hard-coded URL.
const BASE_COLUMNS = [
  {
    label: "Name",
    type: "button",
    typeAttributes: {
      label: { fieldName: "Name" },
      name: ACTION_VIEW,
      variant: "base"
    }
  },
  { label: "Stage", fieldName: "StageName" },
  { label: "Close Date", fieldName: "CloseDate", type: "date-local" },
  { label: "Amount", fieldName: "Amount", type: "currency" },
  {
    label: "At Risk",
    fieldName: AT_RISK_FIELD.fieldApiName,
    type: "boolean",
    initialWidth: 90
  },
  { label: "Reason", fieldName: AT_RISK_REASON_FIELD.fieldApiName }
];

/** Turns an Apex or UI API error into one readable message. */
function reduceError(error) {
  const body = error?.body;
  if (!body) {
    return error?.message ?? "Unknown error";
  }
  const output = body.output;
  const fieldMessages = Object.values(output?.fieldErrors ?? {})
    .flat()
    .map((fieldError) => fieldError.message);
  const pageMessages = (output?.errors ?? []).map(
    (pageError) => pageError.message
  );
  const messages = [...pageMessages, ...fieldMessages];
  return messages.length
    ? messages.join(" ")
    : (body.message ?? "Unknown error");
}

/**
 * Account record page card: the Account's open Opportunities, soonest close date first (max 10),
 * with a row action to flag a deal as at risk with a reason, or to clear the flag.
 */
export default class AccountOpenOpportunities extends NavigationMixin(
  LightningElement
) {
  rows = [];
  totalCount = 0;
  errorMessage;
  isLoading = true;
  hasAccess;
  canEdit = false;
  reasonOptions = [];

  objectInfo;
  wiredResult;
  _recordId;
  _loadedAccountId;

  @api
  get recordId() {
    return this._recordId;
  }
  set recordId(value) {
    if (value === this._recordId) {
      return;
    }
    this._recordId = value;
    this._loadedAccountId = undefined;
    this.rows = [];
    this.totalCount = 0;
    this.errorMessage = undefined;
    this.isLoading = this.hasAccess !== false;
  }

  /** Only query once we know the user can see the at-risk fields. */
  get queryAccountId() {
    return this.hasAccess ? this._recordId : undefined;
  }

  get recordTypeId() {
    return this.hasAccess ? this.objectInfo?.defaultRecordTypeId : undefined;
  }

  @wire(getObjectInfo, { objectApiName: OPPORTUNITY_OBJECT })
  wiredObjectInfo({ data, error }) {
    if (data) {
      this.objectInfo = data;
      const atRisk = data.fields?.[AT_RISK_FIELD.fieldApiName];
      const reason = data.fields?.[AT_RISK_REASON_FIELD.fieldApiName];
      this.hasAccess = Boolean(atRisk && reason);
      // Read-only field access: show the list without the flag actions.
      this.canEdit = Boolean(atRisk?.updateable && reason?.updateable);
    } else if (error) {
      this.hasAccess = false;
      this.canEdit = false;
    }
    if (this.hasAccess === false) {
      this.isLoading = false;
    }
  }

  @wire(getPicklistValues, {
    recordTypeId: "$recordTypeId",
    fieldApiName: AT_RISK_REASON_FIELD
  })
  wiredReasons({ data, error }) {
    if (data) {
      this.reasonOptions = data.values.map(({ label, value }) => ({
        label,
        value
      }));
    } else if (error) {
      this.reasonOptions = [];
    }
  }

  get columns() {
    return this.canEdit ? [...BASE_COLUMNS, ACTION_COLUMN] : BASE_COLUMNS;
  }

  @wire(getOpenOpportunities, { accountId: "$queryAccountId" })
  wiredOpportunities(result) {
    this.wiredResult = result;
    const { data, error } = result;
    if (data) {
      if (data.accountId !== this._recordId) {
        return; // result for an earlier recordId
      }
      this.rows = data.records;
      this.totalCount = data.totalCount;
      this.errorMessage = undefined;
      this.isLoading = false;
      this._loadedAccountId = data.accountId;
    } else if (error) {
      // A wire error doesn't say which Account it belongs to. Once the current Account has loaded,
      // a later error (e.g. a late one for an earlier recordId) must not wipe its list.
      if (this._loadedAccountId === this._recordId) {
        return;
      }
      this.rows = [];
      this.totalCount = 0;
      this.errorMessage = reduceError(error);
      this.isLoading = false;
    }
  }

  get showNoAccess() {
    return !this.isLoading && this.hasAccess === false;
  }

  get showError() {
    return !this.isLoading && this.hasAccess && Boolean(this.errorMessage);
  }

  get showTable() {
    return (
      !this.isLoading &&
      this.hasAccess &&
      !this.errorMessage &&
      this.rows.length > 0
    );
  }

  get showEmpty() {
    return (
      !this.isLoading &&
      this.hasAccess &&
      !this.errorMessage &&
      this.rows.length === 0
    );
  }

  get showCountHint() {
    return this.totalCount > this.rows.length;
  }

  get countHint() {
    return `Showing ${this.rows.length} of ${this.totalCount}`;
  }

  async handleRowAction(event) {
    const { action, row } = event.detail;
    if (action.name === ACTION_VIEW) {
      this[NavigationMixin.Navigate]({
        type: "standard__recordPage",
        attributes: {
          recordId: row.Id,
          objectApiName: OPPORTUNITY_OBJECT.objectApiName,
          actionName: "view"
        }
      });
    } else if (action.name === ACTION_FLAG) {
      if (!this.reasonOptions.length) {
        this.dispatchEvent(
          new ShowToastEvent({
            title: "Could not flag the deal",
            message: REASONS_UNAVAILABLE,
            variant: "error"
          })
        );
        return;
      }
      const reason = await RiskModal.open({
        size: "small",
        label: "Flag deal as at risk",
        description: "Pick the reason why this deal is at risk",
        options: this.reasonOptions,
        opportunityName: row.Name
      });
      if (reason) {
        await this.saveRisk(row.Id, true, reason);
      }
    } else if (action.name === ACTION_CLEAR) {
      await this.saveRisk(row.Id, false, null);
    }
  }

  async saveRisk(opportunityId, atRisk, reason) {
    try {
      await updateRecord({
        fields: {
          Id: opportunityId,
          [AT_RISK_FIELD.fieldApiName]: atRisk,
          [AT_RISK_REASON_FIELD.fieldApiName]: reason
        }
      });
      this.dispatchEvent(
        new ShowToastEvent({
          title: atRisk ? "Deal flagged as at risk" : "At-risk flag cleared",
          variant: "success"
        })
      );
      await refreshApex(this.wiredResult);
    } catch (error) {
      this.dispatchEvent(
        new ShowToastEvent({
          title: "Could not save the flag",
          message: reduceError(error),
          variant: "error"
        })
      );
    }
  }
}
