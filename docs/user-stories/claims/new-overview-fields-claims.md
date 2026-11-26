#### **USER Story:**

**As a Legal user working on claims,**
**I want** the Overview tab of a claim to have a Short Title, a Time Bar date, links to Related Claims and Recovery Claims, and the Consignee, Shipper and Carrier
**So that** I can recognise a claim by a short name, see when it becomes time-barred, find the other claims that belong to the same event or recovery, and record the cargo parties on the claim itself.

> Client request from Lena Pickenpack (UHL, Legal), Teams message of 16.11.2026, with her answers to our follow-up questions in the same chat. The request has three parts, each its own story: the new fields of the **Overview tab** (this story), the new Financials fields and the Accounting section, and the new Litigation tab.
>
> **What exists today:** the Overview tab has the **Core Details** and **Additional Information** sections, and the two overlays do not have the same order. The **New Claim overlay** keeps the original order: Core Details holds Voyage, Vessel, Related Fixture, Date of Incident, Location, Short Claim Description, Steps Taken So Far, Required Assistance from Insurance, Claimant, Claimant Reference Number, Representative of Claimant, Port Agent, Date of Notification to Broker and Legal Entity; Additional Information holds Type of Cover, Type of Claim, Broker, Broker Reference Number, Insurer, Insurer Reference Number, Priority, Recovery Right Exists, Status Description, Claim Status and PIC Legal. The **Edit overlay** has the order set in [claimant-optional-and-field-order-claims.md](claimant-optional-and-field-order-claims.md), where the claimant details, including Representative of Claimant, are the first fields of Additional Information. The claim has a mandatory **Short Claim Description**, a **Recovery Right Exists** dropdown and, in the Edit overlay, a **Resolution Path** dropdown. It has no way to link one claim to another.
>
> **Related Claim and Recovery Claim, in Lena's words:** a **Related Claim** is a different claim from the same event, vessel or time, with different parties. A **Recovery Claim** is a claim against another party (for example another carrier) for the same loss.

---

#### **acceptance criteria:**

1. **Where the new fields apply**

   * **New Claim overlay** (opened from the Claims module or from a Voyage's Incident/Claim tab) and the **Edit Claim overlay**, Overview tab, for every claim.
   * Not changed: the other tabs, the Claims listing (columns, filters, search), the History pop-up, PDF Export, Copy Template and Send as Email, and the existing fields.
   * All seven new fields are **optional**. Short Claim Description stays mandatory. No other required or optional status changes.

2. **The new fields and where they sit**

   The two overlays are ordered differently today (see the note above), so the position is given for each. Fields are placed in the two-column layout of the overlay, as today.

   | **Field** | **Type** | **New Claim overlay** | **Edit Claim overlay** |
   | --- | --- | --- | --- |
   | Short Title | Free text, one line | **Core Details:** in a new row directly above Short Claim Description, left cell | **Core Details:** in a new row between the Location / Port Agent row and Short Claim Description, left cell |
   | Time Bar | Date picker | Same row as Short Title, right cell | Same row as Short Title, right cell |
   | Consignee | Free text | **Core Details:** in a new row directly below the row holding Representative of Claimant and Port Agent, left cell | **Additional Information:** in the empty cell to the right of Representative of Claimant |
   | Shipper | Free text | Same row as Consignee, right cell | The next row, left cell, before Type of Cover |
   | Carrier | Free text | The next row, left cell | Same row as Shipper, right cell |
   | Recovery Claim | Link to existing claims | **Additional Information:** its own full-width row directly below the row holding Priority and Recovery Right Exists, above Status Description | **Additional Information:** its own full-width row directly below the row holding Recovery Right Exists and Resolution Path, above Date Settled & Claim Duration |
   | Related Claim | Link to existing claims | Its own full-width row directly below Recovery Claim | Its own full-width row directly below Recovery Claim |

   * Fields that already exist keep their order and their place in the section they are in today. In particular, **Representative of Claimant** stays in Core Details in the New Claim overlay and stays in Additional Information in the Edit overlay.
   * Fields that follow a new field move down to make room. Where a new row holds only one field, the other cell stays empty, as with Required Assistance from Insurance in the New Claim overlay.

3. **Who can see and edit the new fields**

   * The new fields are for **users with the Legal permission** (the "Legal" checkbox on the user's record, the same permission that governs creating, editing and deleting claims).
   * **New Claim overlay:** the seven fields are shown **only to users with the Legal permission**, who can fill them. For every other user they are **not shown** at all.
   * **Edit Claim overlay:** users with the Legal permission can edit them. Every other user who opens the claim sees them **read-only**, like every other field of the claim.
   * This is enforced on the server as well: a user without the Legal permission cannot set any of these fields, even by a direct call.

4. **Short Title**

   * A free-text field, in addition to Short Claim Description, which stays mandatory and still fills the Description column of the Claims listing.
   * Short Title is optional and can stay empty. Its maximum length is to be given by Lena (see Open Points).

5. **Time Bar**

   * An optional **date**, in the date format used elsewhere in the overlay. It holds a date only, no time.
   * No validation against the Date of Incident or today's date. A date in the past can be entered.
   * A time extension is **not** recorded here. The Time Bar keeps the date that was entered. Time extensions belong to the Litigation tab (separate story).
   * The flag that marks a claim whose Time Bar is near is **not part of this story** (see Open Points).

6. **Related Claim**

   * The user picks **one or more existing claims** from a searchable list, found by Claim No or Short Claim Description. Each chosen claim is shown as a **removable chip** with its Claim No, like Related Fixture.
   * **Any claim can be picked**, whatever its voyage, vessel, Legal Entity, status or who created it, except the claim itself. A claim cannot be picked twice, and claims in the Trash are not offered.
   * The link works **both ways**: when claim A lists claim B as Related Claim, claim B shows claim A in its own Related Claim field, without B being edited. Removing the link on either claim removes it on both.
   * The link is made when the claim is saved. When a new claim is created with Related Claims, they show it from the first save.
   * A claim moved to the Trash is no longer shown in the Related Claim field of other claims. If it is restored, the link is shown again. A claim that is permanently deleted loses its links.
   * Linking changes nothing else on either claim: no amount, status or other field is copied or recalculated.

7. **Recovery Claim**

   * Works like Related Claim (criterion 6): one or more existing claims, searchable, shown as removable chips, any claim except itself, shown on both claims, with the same Trash behaviour.
   * It is **always available**. It does not depend on **Recovery Right Exists**: the field can be filled when Recovery Right Exists is No, Yes or empty, and changing Recovery Right Exists never clears it.
   * The amount of a Recovery Claim is **not taken over** into the claim. The **Recovery Amount** in the Financials tab is still typed by hand and is not linked to the Recovery Claim.
   * A claim can be both a Related Claim and a Recovery Claim of the same claim. The two fields are independent, with no rule between them.

8. **Consignee, Shipper and Carrier**

   * Three optional free-text fields, one value each, with the same maximum length as the Claimant field.
   * They are not connected to any other field, list or master data.

9. **Existing claims, History and exports**

   * Every existing claim opens with the new fields empty. Nothing is migrated or entered automatically.
   * Changes to the new fields are recorded in the claim's **History** with the field name, like any other field. Adding or removing a link is recorded on **both** claims.
   * The Claims listing, search and filters, PDF Export, Copy Template and Send as Email are not affected and do not show the new fields.

---

#### **Scope:**

| **Area** | **Change** |
| --- | --- |
| Claims → New Claim overlay and Edit Claim overlay → Overview → Core Details | New fields Short Title and Time Bar, in one row above Short Claim Description. In the New Claim overlay also Consignee, Shipper and Carrier, below the Representative of Claimant / Port Agent row |
| Claims → New Claim overlay and Edit Claim overlay → Overview → Additional Information | New fields Recovery Claim and Related Claim below Recovery Right Exists. In the Edit overlay also Consignee, Shipper and Carrier, starting in the empty cell next to Representative of Claimant |
| Claims → claim links | New two-way links between claims for Related Claim and Recovery Claim |
| Claims → permissions | New fields shown in the New Claim overlay to Legal-permission users only; read-only for others in the Edit overlay |

---

#### **Out of Scope:**

* The new Financials fields (Amount, Insurance Reimbursement), the Accounting section and the Guarantees: separate story.
* The new **Litigation** tab, including time extensions: separate story, waiting for Lena's field list.
* The flag for a claim whose Time Bar is near, and any notification about it. COEMS notifications are on hold.
* Showing the new fields as listing columns, filters, search terms, cards, PDF Export, Copy Template or Send as Email content.
* Opening the linked claim directly from its chip.
* Copying amounts from a Recovery Claim, or adding up linked claims.
* Changing the order of the existing fields or of the other tabs.

---

#### **Open Points:**

* **Short Title, maximum length:** Lena will give it later. Until then the field is a one-line free text without a limit in this story.
* **Time Bar flag:** Lena will say how near the date must be (number of days) and how the claim is flagged (badge, colour, listing). Until then this story has only the date field.
* **Assumptions where Lena gave no rule:** please confirm.
  * The positions in criterion 2 (she gave no positions). The positions follow the New Claim overlay and the Edit overlay as they are on UAT.
  * Users without the Legal permission do not see the new fields in the New Claim overlay, and see them read-only in the Edit overlay.
  * A claim can have several Recovery Claims. The link is shown on both claims in the same field, with no direction.
