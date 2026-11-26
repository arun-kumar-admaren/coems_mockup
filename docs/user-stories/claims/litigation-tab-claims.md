#### **USER Story:**

**As a Legal user working on claims,**
**I want** a Litigation tab on every claim where I record the litigation or arbitration case: its status, our legal counsel, the time extensions, the key dates and deadlines, the counterparties and their counsel, the dispute resolution institution and the court appearance
**So that** the status and the deadlines of a case are in one place on the claim and nothing has to be tracked outside COEMS.

> Client request from Lena Pickenpack (UHL, Legal), Teams message of 16.11.2026, with her answers to our follow-up questions and her complete field list of 26.11.2026. This is the third of three stories for that request: the new Overview fields ([new-overview-fields-claims.md](new-overview-fields-claims.md)), the Financials changes ([new-financials-fields-claims.md](new-financials-fields-claims.md)) and the Litigation tab (this story).
>
> **Lena's decisions:** the tab is **always visible**, whatever the Resolution Path. A claim has **one** litigation case. The five counterparties are not a hard limit: the tab starts with **one** counterparty and offers to **add more**. The field list below is her final list. "Claim received from counterparty", which was in her first screenshot, is not in it and is not part of this story.
>
> **Lists:** Lena's list says the company dropdowns use the companies of M-Files (from Business Central and CRM). The M-Files integration is planned but does not exist yet, so until then those dropdowns use the **Customers** list in COEMS, shown by the customer's **Name**. When the integration is done, the customers list will be updated from it and nothing changes on this tab. **Respondent UNITED Company** uses the list of **Offices** in COEMS.

---

#### **acceptance criteria:**

1. **New "Litigation" tab**

   * A new **Litigation** tab is added to the Claim **Edit overlay**, directly after **Financials** and before **Closure**. The tab order becomes: Overview, Legal Review, Incidents, Insurance, Financials, Litigation, Closure, Documents (and Notes, which stays last).
   * It is shown for **every claim**, always. It does not depend on the Resolution Path, the Claim Status or any other field.
   * Available in **Edit mode only**, like the other tabs: not shown in the New Claim overlay, whether the claim is created from the Claims module or from a Voyage. It appears once the claim has been saved. The same tab appears when the claim is opened from the Claims listing or from the Voyage module's Incident/Claim tab.
   * A claim has **one** litigation case. The tab shows its fields directly, with no list of cases and no "add case" action.

2. **Who can use it**

   * Users with the **Legal permission** can fill and change the fields. Every other user who opens the claim sees the tab with all fields **read-only**.
   * This is also enforced on the server: a user without the Legal permission cannot change them, even by a direct call.

3. **The fields, in order**

   The fields follow Lena's list, in the two-column layout of the other tabs, two per row from top to bottom. **Notes on time extension** and **Court appearance location** take the full width.

   | **#** | **Field** | **Type** | **Values / source** |
   | --- | --- | --- | --- |
   | 1 | Litigation case status | Dropdown | Arbitration, Litigation (court), Mediation, Pre-litigation |
   | 2 | Respondent UNITED Company | Dropdown | The list of Offices in COEMS |
   | 3 | Our legal counsel | Dropdown | The list of Customers in COEMS (Name) |
   | 4 | Our legal counsel notified | Date | |
   | 5 | Time extension given | Date | |
   | 6 | Time extension received | Date | |
   | 7 | Notes on time extension | Free text | Up to 10,000 characters, like Status Description |
   | 8 | Claim filed with court | Date | |
   | 9 | Claim issued | Date | |
   | 10 | Claim served on counterparty | Date | |
   | 11 | Counterparty response deadline | Date | |
   | 12 | Our response deadline | Date | |
   | 13 | Counterparty no. 1 and Counterparty counsel no. 1 (and more, criterion 5) | Dropdown, Dropdown | The list of Customers in COEMS (Name), for both |
   | 14 | Dispute resolution institution | Dropdown | Ad-hoc arbitration, HKIAC, ICC, LCIA, LMAA, National Court, SIAC |
   | 15 | Court appearance date | Date | |
   | 16 | Court appearance location | Free text | One line, same limit as the Location field in the Overview |

4. **Every field is always shown and optional**

   * All fields are shown on every case. There is no difference between a case where UNITED files the claim and one where UNITED is sued, and the user is never asked which one it is.
   * **No field is mandatory.** The tab can be saved with all fields empty, and the claim can be saved without ever opening it.
   * The dropdowns start empty, with no default value, and can be cleared again.

5. **Counterparties**

   * The tab starts with **one** row, **Counterparty no. 1** and **Counterparty counsel no. 1**, side by side. Both are dropdowns of the Customers list, both optional.
   * A **"+ Counterparty"** button below the rows adds another row, numbered no. 2, no. 3 and so on. There is **no maximum** number of counterparties.
   * Every row except the first has a remove (X) icon. If the row holds a value, a confirmation is shown before it is removed. The first row cannot be removed, but its two values can be cleared. After a row is removed the remaining rows are renumbered.
   * Rows keep the order in which they were added. A row where both dropdowns are empty is not saved.
   * The same customer can be chosen in more than one row. The tab does not check for duplicates.

6. **Dates and deadlines**

   * All date fields are optional date pickers, in the date format used elsewhere in the claim overlay. Past and future dates are allowed.
   * **No validation between the dates**, and none against the Time Bar or any other date on the claim.
   * The two response deadlines are **typed in**. Nothing is calculated, no reminder is created and no flag is shown when a date is near or passed.
   * **Court appearance date** holds one date.
   * Entering a **Time extension** does not change the **Time Bar** in the Overview. They are kept separately.

7. **No connection to other fields**

   * The Litigation case status is independent of the Resolution Path and of the Claim Status: changing one never changes the other.
   * Nothing on this tab changes the Financials, the Legal Review or any other tab.

8. **Existing claims, History and other screens**

   * Every existing claim opens with an empty Litigation tab. Nothing is migrated or entered automatically.
   * Changes to the fields are recorded in the claim's **History** with the field name, like any other field. Adding or removing a counterparty row is recorded as well.
   * The Claims listing, search and filters, PDF Export, Copy Template and Send as Email are not affected and do not show the Litigation fields.

---

#### **Scope:**

| **Area** | **Change** |
| --- | --- |
| Claims → Edit Claim overlay → tabs | New Litigation tab after Financials, always visible, Edit mode only |
| Claims → Edit Claim overlay → Litigation tab | Sixteen fields in Lena's order, with the Counterparty / Counterparty counsel rows that can be added |
| Claims → permissions | Litigation fields editable by Legal-permission users only; read-only for others |

---

#### **Out of Scope:**

* The M-Files integration and the M-Files list of companies. The dropdowns use the Customers list for now.
* More than one litigation case per claim, and a list of several court appearances.
* The field "Claim received from counterparty", which is not in Lena's final list.
* Calculating deadlines, reminders, flags for near or passed dates, and notifications. COEMS notifications are on hold.
* Showing Litigation fields as listing columns, filters, search terms, or in the PDF Export, Copy Template or Send as Email.
* Any change to the Time Bar, the Resolution Path, the Financials or the other tabs.

---

#### **Open Points:**

* **Assumptions where Lena gave no rule:** please confirm.
  * The tab position, directly after Financials.
  * Users without the Legal permission see the tab read-only.
  * The Counterparty rows: the first row cannot be removed, there is no maximum, and a row with both dropdowns empty is not saved.
  * Court appearance date holds a single date, as her list shows one date field.
