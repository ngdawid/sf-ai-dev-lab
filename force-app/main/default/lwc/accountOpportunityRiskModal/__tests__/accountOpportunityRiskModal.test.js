import { createElement } from "lwc";
import AccountOpportunityRiskModal from "c/accountOpportunityRiskModal";

const OPTIONS = [
  { label: "Budget", value: "Budget" },
  { label: "Other", value: "Other" }
];

function createModal() {
  const element = createElement("c-account-opportunity-risk-modal", {
    is: AccountOpportunityRiskModal
  });
  element.options = OPTIONS;
  element.opportunityName = "Big Deal";
  document.body.appendChild(element);
  const closeHandler = jest.fn();
  element.addEventListener("modalclose", closeHandler);
  return { element, closeHandler };
}

function clickButton(element, label) {
  const button = [
    ...element.shadowRoot.querySelectorAll("lightning-button")
  ].find((b) => b.label === label);
  button.click();
}

describe("c-account-opportunity-risk-modal", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
  });

  it("shows the opportunity name and the reason options", () => {
    const { element } = createModal();

    expect(
      element.shadowRoot.querySelector("lightning-modal-body p").textContent
    ).toBe("Big Deal");
    const combobox = element.shadowRoot.querySelector("lightning-combobox");
    expect(combobox.options).toEqual(OPTIONS);
    expect(combobox.required).toBe(true);
  });

  it("closes with the picked reason on save", async () => {
    const { element, closeHandler } = createModal();
    const combobox = element.shadowRoot.querySelector("lightning-combobox");
    combobox.dispatchEvent(
      new CustomEvent("change", { detail: { value: "Budget" } })
    );
    await Promise.resolve();

    clickButton(element, "Save");

    expect(closeHandler).toHaveBeenCalledTimes(1);
    expect(closeHandler.mock.calls[0][0].detail.result).toBe("Budget");
  });

  it("does not close on save without a reason", () => {
    const { element, closeHandler } = createModal();

    clickButton(element, "Save");

    expect(closeHandler).not.toHaveBeenCalled();
  });

  it("closes without a result on cancel", () => {
    const { element, closeHandler } = createModal();

    clickButton(element, "Cancel");

    expect(closeHandler).toHaveBeenCalledTimes(1);
    expect(closeHandler.mock.calls[0][0].detail.result).toBeUndefined();
  });
});
