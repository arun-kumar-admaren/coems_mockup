#### **USER Story:**

**As a Legal user working on claims,**
**I want** the Financials tab of a claim to hold the claim amount, the insurance reimbursement, and an Accounting section with the provision, the receivables and payables from third parties and the guarantees
**So that** the figures Accounting needs are recorded on the claim, and the net exposure shows what is left after the insurer has paid.

> Client request from Lena Pickenpack (UHL, Legal), Teams message of 16.11.2026, with her answers to our follow-up questions in the same chat. This is the second of three stories for that request: the new Overview fields ([new-overview-fields-claims.md](new-overview-fields-claims.md)), the Financials changes (this story) and the new Litigation tab (separate story).
>
> **What exists today:** the Financials tab of the Edit Claim overlay has five sections: **Cost Allocation**, **Claim Values** (Claim Estimate and Claim Size in one row, Settlement Amount alone in the next row), **Insurance Thresholds**, **Recovery** (Recovery Amount and Recovery Date in one row, Outstanding Exposure below them) and **Summary** (three tiles: Total, Total Costs, Net Exposure). All amounts are in USD. Outstanding Exposure and Net Exposure are today calculated the same way: Settlement Amount + Total Costs − Recovery Amount.
>
> **In Lena's words:** the new **Amount** is the actual claim amount, kept for accounting only. **Insurance Reimbursement** is the amount received from the insurer. It is separate from Recovery Amount and reduces the Net Exposure. The Guarantees are Yes/No, with a description for the Other Guarantee.

---

#### **acceptance criteria:**

1. **Where the changes apply, and who can use them**

   * The **Financials tab of the Edit Claim overlay**. The tab only exists once a claim has been saved, so the New Claim overlay is not affected.
   * Users with the **Legal permission** can fill and change the new fields. Every other user who opens the claim sees them **read-only**, like every other field of the tab. This is also enforced on the server: a user without the Legal permission cannot set them, even by a direct call.
   * All new fields are **optional**. A claim can be saved with all of them empty.
   * Nothing else changes: Cost Allocation, Claim Estimate, Claim Size, Settlement Amount (still mandatory), Insurance Thresholds, Recovery Amount, Recovery Date and their rules stay as they are.

2. **The new fields and where they sit**

   | **Field** | **Type** | **Section and position** |
   | --- | --- | --- |
   | Claim Amount | Amount in USD | **Claim Values:** in the empty cell to the right of Settlement Amount |
   | Insurance Reimbursement | Amount in USD | **Recovery:** directly after Recovery Date, left cell of the next row. Outstanding Exposure moves to the right cell of that row and stays the last field of the section |
   | Set up Provision | Amount in USD | **Accounting** (new section), first row, left cell |
   | Receivables from Third Parties | Amount in USD | Accounting, first row, right cell |
   | Payables to Third Parties | Amount in USD | Accounting, second row, left cell |
   | Parent Company Guarantee | Dropdown Yes / No | Accounting, third row, left cell |
   | Performance Bond | Dropdown Yes / No | Accounting, third row, right cell |
   | Bank Guarantee | Dropdown Yes / No | Accounting, fourth row, left cell |
   | Other Guarantee | Dropdown Yes / No | Accounting, fourth row, right cell |
   | Other Guarantee Description | Free text | Accounting, own full-width row below Other Guarantee, only when Other Guarantee is Yes |

   * The new **Accounting** section sits directly below Recovery and above Summary, with a heading in the same style as the other sections. Summary stays the last section.
   * Fields in the Claim Values section keep their order. Claim Estimate, Claim Size and Settlement Amount do not move.

3. **Claim Amount**

   * The field is a USD amount, shown with the **$** prefix like the other amount fields of the tab. It has the same format and validation as Recovery Amount: optional, numeric.
   * It is the actual claim amount, **for accounting only**. It is not used in any calculation: not in Claim Size, the Deductible Exceeded Flag, Total, Total Costs, Net Exposure or Outstanding Exposure, and not in any other total.
   * No validation between Claim Amount, Claim Estimate and Settlement Amount. They can differ.
   * The claim listing's Claim Estimate column is not affected.

4. **Insurance Reimbursement**

   * The amount received from the insurer. It is a USD amount, shown and formatted like Recovery Amount, optional and entered by hand. It has no date and is not taken from the Insurance tab.
   * It is **separate from Recovery Amount**: entering or changing one never changes the other. Recovery Date stays tied to Recovery Amount only (disabled while Recovery Amount is 0) and does not depend on Insurance Reimbursement.
   * **Net Exposure** becomes **Settlement Amount + Total Costs − Recovery Amount − Insurance Reimbursement**. This applies to the Net Exposure tile in the Summary and wherever else Net Exposure is shown or calculated for the claim, including the PDF Export. It updates as the user types, like today.
   * The sub-label of the Net Exposure tile shows the new calculation: "Settlement + Costs − Recovery − Insurance Reimbursement". It may wrap onto two lines.
   * **Outstanding Exposure** stays as it is: (Settlement Amount + Total Costs) − Recovery Amount. Total and Total Costs stay as they are.
   * An empty Insurance Reimbursement counts as 0.
   * If the reimbursement is larger than the rest, Net Exposure is shown as a negative amount with a minus sign. It is coloured like zero (green). The existing colour rule for a positive value (amber) is unchanged.

5. **Accounting section**

   * **Set up Provision**, **Receivables from Third Parties** and **Payables to Third Parties** work like Claim Amount (criterion 3): USD amounts with the **$** prefix, optional, and not used in any calculation, tile or total. They have no other connection to each other or to the other amounts on the tab.
   * **Parent Company Guarantee**, **Performance Bond**, **Bank Guarantee** and **Other Guarantee** are dropdowns with the options **Yes** and **No**. They start empty and are optional. They are not used in any calculation.
   * **Other Guarantee Description** is a free-text field, optional, up to 10,000 characters like Status Description. It appears only when **Other Guarantee = Yes**. When Other Guarantee is changed to No or emptied, the field is hidden and its text is cleared. There is no description field for the other three guarantees.

6. **Existing claims, History and other screens**

   * Every existing claim opens with the new fields empty. Nothing is migrated or entered automatically. Because Insurance Reimbursement is empty, the Net Exposure of existing claims does not change.
   * Changes to the new fields are recorded in the claim's **History** with the field name, like any other field.
   * The Claims listing, search and filters, Copy Template and Send as Email are not affected. The **PDF Export** does not list the new fields, and its Net Exposure uses the new calculation.

---

#### **Scope:**

| **Area** | **Change** |
| --- | --- |
| Claims → Edit Claim overlay → Financials → Claim Values | New field Claim Amount next to Settlement Amount |
| Claims → Edit Claim overlay → Financials → Recovery | New field Insurance Reimbursement after Recovery Date; Outstanding Exposure moves next to it |
| Claims → Edit Claim overlay → Financials → Summary | Net Exposure also subtracts Insurance Reimbursement; tile sub-label updated |
| Claims → Edit Claim overlay → Financials → new Accounting section | Set up Provision, Receivables from Third Parties, Payables to Third Parties, four Yes/No guarantees and the Other Guarantee description |
| Claims → permissions | New fields editable by Legal-permission users only; read-only for others |

---

#### **Out of Scope:**

* The new Overview fields ([new-overview-fields-claims.md](new-overview-fields-claims.md)) and the new **Litigation** tab.
* Adding the new amounts into the Summary tiles, or using them in any other calculation.
* Reducing Outstanding Exposure by the Insurance Reimbursement (see Open Points).
* Taking the Insurance Reimbursement from the Insurance tab, or giving it a date.
* Sending any of the Accounting values to Business Central or another accounting system.
* Showing the new fields as listing columns, filters, or in the PDF Export, Copy Template or Send as Email.
* Notifications about guarantees or reimbursements. COEMS notifications are on hold.
* Changing Cost Allocation, Claim Size, Deductible or any other existing field of the tab.

---

#### **Open Points:**

* **Outstanding Exposure:** Lena said the Insurance Reimbursement reduces the **Net Exposure**. She did not mention Outstanding Exposure, so the story leaves it as it is. The two figures, which are equal today, will then differ by the reimbursement. Confirm with Lena that Outstanding Exposure should not be reduced as well.
* **Label of the Claim Amount:** Lena wrote "Amount". The story calls the field **Claim Amount**, because it sits next to Claim Estimate and Settlement Amount and she described it as the actual claim amount. Confirm the label.
* **Assumptions where Lena gave no rule:** please confirm.
  * The positions in criterion 2, in particular the Accounting section between Recovery and Summary.
  * Users without the Legal permission see the new fields read-only.
