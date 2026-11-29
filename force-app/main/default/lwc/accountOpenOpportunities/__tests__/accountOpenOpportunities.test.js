import { createElement } from "lwc";
import AccountOpenOpportunities from "c/accountOpenOpportunities";
import getOpenOpportunities from "@salesforce/apex/AccountOpportunitiesController.getOpenOpportunities";
import { refreshApex } from "@salesforce/apex";
import { updateRecord } from "lightning/uiRecordApi";
import { getObjectInfo, getPicklistValues } from "lightning/uiObjectInfoApi";
import RiskModal from "c/accountOpportunityRiskModal";

jest.mock(
  "@salesforce/apex/AccountOpportunitiesController.getOpenOpportunities",
  () => {
    const { createApexTestWireAdapter } = require("@salesforce/sfdx-lwc-jest");
    return { default: createApexTestWireAdapter(jest.fn()) };
  },
  { virtual: true }
);
jest.mock(
  "@salesforce/apex",
  () => ({ refreshApex: jest.fn(() => Promise.resolve()) }),
  { virtual: true }
);
jest.mock("c/accountOpportunityRiskModal", () => ({
  __esModule: true,
  default: { open: jest.fn() }
}));
// Records the page references passed to NavigationMixin.Navigate (the default stub drops them).
jest.mock("lightning/navigation", () => {
  const Navigate = Symbol("Navigate");
  const GenerateUrl = Symbol("GenerateUrl");
  const navigate = jest.fn();
  const NavigationMixin = (Base) =>
    class extends Base {
      [Navigate](pageReference) {
        navigate(pageReference);
      }
    };
  NavigationMixin.Navigate = Navigate;
  NavigationMixin.GenerateUrl = GenerateUrl;
  NavigationMixin.navigate = navigate;
  return { NavigationMixin };
});
import { NavigationMixin } from "lightning/navigation";

const ACCOUNT_A = "001000000000001AAA";
const ACCOUNT_B = "001000000000002AAA";
const OBJECT_INFO = {
  defaultRecordTypeId: "012000000000000AAA",
  fields: {
    At_Risk__c: { updateable: true },
    At_Risk_Reason__c: { updateable: true },
    Name: { updateable: true }
  }
};
const READ_ONLY_OBJECT_INFO = {
  defaultRecordTypeId: "012000000000000AAA",
  fields: {
    At_Risk__c: { updateable: false },
    At_Risk_Reason__c: { updateable: false },
    Name: { updateable: true }
  }
};
const PICKLIST = {
  values: [
    { label: "Budget", value: "Budget", attributes: null, validFor: [] },
    { label: "Other", value: "Other", attributes: null, validFor: [] }
  ]
};

function opportunity(id, name, extra = {}) {
  return {
    Id: id,
    Name: name,
    StageName: "Prospecting",
    CloseDate: "2026-12-01",
    Amount: 1000,
    At_Risk__c: false,
    ...extra
  };
}

function result(accountId, records, totalCount = records.length) {
  return { accountId, records, totalCount };
}

// Drains pending microtasks (modal → updateRecord → refreshApex → rerender) without timers.
const flushPromises = () =>
  Array.from({ length: 10 }).reduce(
    (chain) => chain.then(() => undefined),
    Promise.resolve()
  );

async function createComponent(
  recordId = ACCOUNT_A,
  { objectInfo = OBJECT_INFO, picklist = PICKLIST } = {}
) {
  const element = createElement("c-account-open-opportunities", {
    is: AccountOpenOpportunities
  });
  element.recordId = recordId;
  document.body.appendChild(element);
  getObjectInfo.emit(objectInfo);
  if (picklist) {
    getPicklistValues.emit(picklist);
  }
  await flushPromises();
  return element;
}

const query = (element, selector) => element.shadowRoot.querySelector(selector);

const actionColumn = (element) =>
  query(element, "lightning-datatable").columns.find(
    (column) => column.type === "action"
  );

function dispatchRowAction(element, name, row) {
  query(element, "lightning-datatable").dispatchEvent(
    new CustomEvent("rowaction", { detail: { action: { name }, row } })
  );
}

describe("c-account-open-opportunities", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.clearAllMocks();
  });

  it("shows a spinner until the opportunities arrive", async () => {
    const element = await createComponent();

    expect(query(element, "lightning-spinner")).not.toBeNull();
    expect(query(element, "lightning-datatable")).toBeNull();
  });

  it("renders the rows in the order returned", async () => {
    const element = await createComponent();
    getOpenOpportunities.emit(
      result(ACCOUNT_A, [
        opportunity("006000000000001AAA", "Alpha"),
        opportunity("006000000000002AAA", "Bravo")
      ])
    );
    await flushPromises();

    const table = query(element, "lightning-datatable");
    expect(table.data.map((row) => row.Name)).toEqual(["Alpha", "Bravo"]);
    expect(query(element, ".count-hint")).toBeNull();
  });

  it("opens the opportunity record page through NavigationMixin when the name is clicked", async () => {
    const element = await createComponent();
    getOpenOpportunities.emit(
      result(ACCOUNT_A, [opportunity("006000000000001AAA", "Alpha")])
    );
    await flushPromises();

    dispatchRowAction(element, "view", { Id: "006000000000001AAA" });
    await flushPromises();

    expect(NavigationMixin.navigate).toHaveBeenCalledWith({
      type: "standard__recordPage",
      attributes: {
        recordId: "006000000000001AAA",
        objectApiName: "Opportunity",
        actionName: "view"
      }
    });
  });

  it("keeps the current account's list when a late error arrives after a recordId switch", async () => {
    const element = await createComponent(ACCOUNT_A);
    element.recordId = ACCOUNT_B;
    await flushPromises();
    getOpenOpportunities.emit(
      result(ACCOUNT_B, [opportunity("006000000000003AAA", "From B")])
    );
    await flushPromises();

    getOpenOpportunities.error({ message: "Late failure for A" });
    await flushPromises();

    expect(query(element, ".error")).toBeNull();
    expect(
      query(element, "lightning-datatable").data.map((row) => row.Name)
    ).toEqual(["From B"]);
  });

  it("hides the flag actions when the at-risk fields are read-only", async () => {
    const element = await createComponent(ACCOUNT_A, {
      objectInfo: READ_ONLY_OBJECT_INFO
    });
    getOpenOpportunities.emit(
      result(ACCOUNT_A, [opportunity("006000000000001AAA", "Alpha")])
    );
    await flushPromises();

    expect(query(element, "lightning-datatable")).not.toBeNull();
    expect(actionColumn(element)).toBeUndefined();
  });

  it("does not open the reason dialog and shows an error when the reasons failed to load", async () => {
    const element = await createComponent(ACCOUNT_A, { picklist: null });
    getPicklistValues.error();
    getOpenOpportunities.emit(
      result(ACCOUNT_A, [opportunity("006000000000001AAA", "Alpha")])
    );
    await flushPromises();
    const toastHandler = jest.fn();
    element.addEventListener("lightning__showtoast", toastHandler);

    dispatchRowAction(element, "flag", {
      Id: "006000000000001AAA",
      Name: "Alpha"
    });
    await flushPromises();

    expect(RiskModal.open).not.toHaveBeenCalled();
    expect(updateRecord).not.toHaveBeenCalled();
    expect(toastHandler.mock.calls[0][0].detail).toEqual(
      expect.objectContaining({ variant: "error" })
    );
  });

  it("shows 'Showing 10 of N' when there are more open opportunities", async () => {
    const element = await createComponent();
    const records = Array.from({ length: 10 }, (_, i) =>
      opportunity(`0060000000000${10 + i}AAA`, `Deal ${i}`)
    );
    getOpenOpportunities.emit(result(ACCOUNT_A, records, 12));
    await flushPromises();

    expect(query(element, ".count-hint").textContent).toBe("Showing 10 of 12");
  });

  it("shows an empty state without open opportunities", async () => {
    const element = await createComponent();
    getOpenOpportunities.emit(result(ACCOUNT_A, []));
    await flushPromises();

    expect(query(element, ".empty")).not.toBeNull();
    expect(query(element, "lightning-datatable")).toBeNull();
  });

  it("shows the error message when loading fails", async () => {
    const element = await createComponent();
    getOpenOpportunities.error({ message: "Could not load" });
    await flushPromises();

    expect(query(element, ".error").textContent).toBe("Could not load");
  });

  it("shows a no-access message when the at-risk fields are not visible", async () => {
    const element = createElement("c-account-open-opportunities", {
      is: AccountOpenOpportunities
    });
    element.recordId = ACCOUNT_A;
    document.body.appendChild(element);
    getObjectInfo.emit({
      defaultRecordTypeId: "012000000000000AAA",
      fields: { Name: {} }
    });
    await flushPromises();

    expect(query(element, ".no-access")).not.toBeNull();
    expect(query(element, "lightning-spinner")).toBeNull();
  });

  it("resets on a recordId switch and ignores a late result for the earlier record", async () => {
    const element = await createComponent(ACCOUNT_A);
    getOpenOpportunities.emit(
      result(ACCOUNT_A, [opportunity("006000000000001AAA", "From A")])
    );
    await flushPromises();

    element.recordId = ACCOUNT_B;
    await flushPromises();
    expect(query(element, "lightning-spinner")).not.toBeNull();
    expect(query(element, "lightning-datatable")).toBeNull();

    getOpenOpportunities.emit(
      result(ACCOUNT_A, [opportunity("006000000000001AAA", "Late from A")])
    );
    await flushPromises();
    expect(query(element, "lightning-spinner")).not.toBeNull();

    getOpenOpportunities.emit(
      result(ACCOUNT_B, [opportunity("006000000000003AAA", "From B")])
    );
    await flushPromises();
    expect(
      query(element, "lightning-datatable").data.map((row) => row.Name)
    ).toEqual(["From B"]);
  });

  it("offers 'Flag at risk' for unflagged and 'Clear flag' for flagged rows", async () => {
    const element = await createComponent();
    getOpenOpportunities.emit(
      result(ACCOUNT_A, [opportunity("006000000000001AAA", "Alpha")])
    );
    await flushPromises();

    const { rowActions } = actionColumn(element).typeAttributes;
    const done = jest.fn();
    rowActions({ At_Risk__c: false }, done);
    rowActions({ At_Risk__c: true }, done);

    expect(done.mock.calls[0][0]).toEqual([
      { label: "Flag at risk", name: "flag" }
    ]);
    expect(done.mock.calls[1][0]).toEqual([
      { label: "Clear flag", name: "clear_flag" }
    ]);
  });

  it("flags a deal with the picked reason and refreshes the list", async () => {
    RiskModal.open.mockResolvedValue("Budget");
    const element = await createComponent();
    getOpenOpportunities.emit(
      result(ACCOUNT_A, [opportunity("006000000000001AAA", "Alpha")])
    );
    await flushPromises();

    query(element, "lightning-datatable").dispatchEvent(
      new CustomEvent("rowaction", {
        detail: {
          action: { name: "flag" },
          row: { Id: "006000000000001AAA", Name: "Alpha" }
        }
      })
    );
    await flushPromises();

    expect(RiskModal.open).toHaveBeenCalledWith(
      expect.objectContaining({
        opportunityName: "Alpha",
        options: [
          { label: "Budget", value: "Budget" },
          { label: "Other", value: "Other" }
        ]
      })
    );
    expect(updateRecord).toHaveBeenCalledWith({
      fields: {
        Id: "006000000000001AAA",
        At_Risk__c: true,
        At_Risk_Reason__c: "Budget"
      }
    });
    expect(refreshApex).toHaveBeenCalledTimes(1);
  });

  it("does not save when the reason dialog is cancelled", async () => {
    RiskModal.open.mockResolvedValue(undefined);
    const element = await createComponent();
    getOpenOpportunities.emit(
      result(ACCOUNT_A, [opportunity("006000000000001AAA", "Alpha")])
    );
    await flushPromises();

    query(element, "lightning-datatable").dispatchEvent(
      new CustomEvent("rowaction", {
        detail: {
          action: { name: "flag" },
          row: { Id: "006000000000001AAA", Name: "Alpha" }
        }
      })
    );
    await flushPromises();

    expect(updateRecord).not.toHaveBeenCalled();
  });

  it("clears the flag and the reason", async () => {
    const element = await createComponent();
    getOpenOpportunities.emit(
      result(ACCOUNT_A, [
        opportunity("006000000000001AAA", "Alpha", {
          At_Risk__c: true,
          At_Risk_Reason__c: "Budget"
        })
      ])
    );
    await flushPromises();

    query(element, "lightning-datatable").dispatchEvent(
      new CustomEvent("rowaction", {
        detail: {
          action: { name: "clear_flag" },
          row: { Id: "006000000000001AAA", Name: "Alpha" }
        }
      })
    );
    await flushPromises();

    expect(RiskModal.open).not.toHaveBeenCalled();
    expect(updateRecord).toHaveBeenCalledWith({
      fields: {
        Id: "006000000000001AAA",
        At_Risk__c: false,
        At_Risk_Reason__c: null
      }
    });
  });

  it("shows an error toast with the validation message when the save fails", async () => {
    updateRecord.mockRejectedValueOnce({
      body: {
        message: "Update failed",
        output: {
          errors: [],
          fieldErrors: { At_Risk_Reason__c: [{ message: "Pick a reason." }] }
        }
      }
    });
    const element = await createComponent();
    getOpenOpportunities.emit(
      result(ACCOUNT_A, [opportunity("006000000000001AAA", "Alpha")])
    );
    await flushPromises();
    const toastHandler = jest.fn();
    element.addEventListener("lightning__showtoast", toastHandler);

    query(element, "lightning-datatable").dispatchEvent(
      new CustomEvent("rowaction", {
        detail: {
          action: { name: "clear_flag" },
          row: { Id: "006000000000001AAA", Name: "Alpha" }
        }
      })
    );
    await flushPromises();

    expect(toastHandler).toHaveBeenCalledTimes(1);
    expect(toastHandler.mock.calls[0][0].detail).toEqual(
      expect.objectContaining({ variant: "error", message: "Pick a reason." })
    );
    expect(refreshApex).not.toHaveBeenCalled();
  });
});
