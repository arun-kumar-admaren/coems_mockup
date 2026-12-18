#### **USER Story:**

**As an** operator working on a Voyage,
**I want** every port call that has sailed (ATS entered) to show a clear reminder to rate the Port Agent, and the Voyage to stay open until every Port Agent has been rated,
**So that** every port call ends with an agent rating, the rating is easy to find, and the agent evaluation in the Preferred Agent List is complete.

> Raised after the UHL meeting of 17 November 2026 (section 9.2 of the minutes: "mandatory rating by the operator after every port call, easy to find"). COEMS already has the **Port Agent Rating** in the port call, **Rating** tab (**Add New Rating**: Overall, Communication, Organization and Cost Awareness, 1 to 5 stars, and Remarks). This story makes it mandatory and easy to find; the rating form is otherwise unchanged. The separate **Port Call Rating** dropdown on the same tab is not part of this story. Checked on the testing environment (`coems.testing.admaren.org`): the Voyage statuses are Preplanning, Finalised, Active and Completed, and the Itinerary of the Voyage lists the port call lines. **ATS** is the Actual Time of Sailing of the port call.

---

#### **acceptance criteria:**

1. **Blinking info icon on the port call line**

   * In the **Itinerary** of the Voyage, a port call line shows a **blinking info icon** when:
     * the port call has an **ATS**, and
     * the Port Agent has **not been rated**, that is there is no Port Agent Rating with **Overall** stars for the **Port Agency selected on that port call** (AC 2).
   * The icon appears as soon as the ATS is entered or changed on the port call, if the Port Agent has not been rated.
   * Port calls **without an ATS** (not visited yet) do not show the icon.
   * The tooltip of the icon is **Add Port agent rating**.
   * Clicking the icon opens the port call on its **Rating** tab, where the **Add New Rating** button of the **Port Agent Rating** is.
   * The icon disappears as soon as a Port Agent Rating with Overall stars is saved for the agent of that port call.
   * The icon is shown again if that rating is deleted, or if the Port Agency of the port call is changed to an agency that has no rating on this port call. A rating counts only for the agency it was given to.
   * Changing the ATS of a port call that has already been rated does **not** bring the icon back.

2. **A Port Agent Rating must have the Overall stars**

   * The **Overall** stars are mandatory when a Port Agent Rating is added with **Add New Rating** and when it is edited. A rating cannot be saved without them, and the Overall row is marked as required.
   * Communication, Organization, Cost Awareness and Remarks stay optional.
   * Ratings saved before this change stay as they are and count as rated, even if they have no stars.

3. **The Voyage cannot be moved to Completed while a rating is pending**

   * When the user moves a Voyage to **Completed**, the system checks every port call of the Voyage that has an **ATS**. If any of them has no Port Agent Rating (AC 1), or no Port Agency selected (AC 4), the move is **blocked** and the Voyage keeps its current status.
   * A message names the port calls that are still missing a rating, for example "The voyage cannot be completed. Add the Port Agent rating for: Hamburg, Rotterdam."
   * Port calls **without an ATS** are not checked.
   * Once every port call with an ATS has been rated, the Voyage can be moved to Completed as today.
   * Moving the Voyage to any other status is not affected, and Voyages that are already Completed stay as they are.

4. **Port calls with an ATS but no Port Agency**

   * A port call that has an ATS but **no Port Agency selected** counts as **pending**: it shows the icon (AC 1) and it blocks the move to Completed (AC 3).
   * Clicking the icon opens the **Rating** tab, which keeps its existing message "No Port agency has been Assigned to this Port Call" and the disabled **Add New Rating** button until the operator has selected the Port Agency on the port call.
   * Once the Port Agency is selected, the operator can add the rating, and the icon goes away as in AC 1.

---

#### **Scope:**

| **Area** | **Change** |
| --- | --- |
| Voyage → Itinerary → port call line | Blinking info icon with the tooltip **Add Port agent rating** while a port call with an ATS has no Port Agent Rating; click opens the Rating tab |
| Voyage → port call → Rating tab → Port Agent Rating → Add New Rating (and edit) | **Overall** stars are mandatory |
| Voyage → Status | Moving the Voyage to **Completed** is blocked while a port call with an ATS has no rating or no Port Agency |
| Voyage → port call → Rating tab → Port Call Rating | Unchanged |

---

#### **Out of Scope:**

* Reworking the rating screen or its criteria, a point system, or the thumbs up / down in DA Desk.
* Any other reminder or list of pending ratings: a column or filter in the Voyage listing, a Dashboard widget, e-mails or notifications.
* Blocking any other Voyage status (Preplanning, Finalised, Active).
* Showing the ratings sorted by country and preferred-agent status.
* The **Port Call Rating** dropdown.
* Voyages that are already Completed.
* Changes to who is allowed to add, edit or delete a rating.
