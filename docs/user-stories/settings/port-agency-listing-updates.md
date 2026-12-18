#### **USER Story:**

**As a** user working with the Port Agency list,
**I want** the list to open on Country, show the preferred agent of each country and port highlighted and first, show each agency's Agent Type and primary country, and let me show only Preferred Agents or only Charterer's Agents,
**So that** I find the agent we normally use in a country or at a port at a glance, and can keep the agents nominated by the charterer apart.

> Raised after the UHL meeting of 17 November 2026 (agent database, section 9.3 of the minutes, ticket COEMS-25156). It builds on the **Port Agency listing group view** (Agency, Port and Country, COEMS-25893) on the testing environment, and on the story **Port Agency - agent record updates**, which adds the **Agent Type**, **Preferred agent for this country** and **Primary country** settings that this story shows. Checked on the testing environment (`coems.testing.admaren.org`). The Port Agency listing shows the Agency view as a table, and the Port and Country views as line items (ports or countries) that open into a sub-list of agencies.

---

#### **acceptance criteria:**

1. **The listing opens on Country**

   * The group button of the Port Agency listing keeps its three options, but the order changes from **Agency**, **Port**, **Country** to **Country**, **Agency**, **Port**. **Country is the default**: every time the Port Agency listing is opened, it opens in the Country view. This replaces "Agency is the default" in the Port Agency listing group view story.
   * The Agency view and the Port view are still one click away and stay as they are.

2. **New columns: Agent Type and Primary Country**

   * The Port Agency listing gets two new columns: **Agent Type**, shown after **Name**, and **Primary Country**, shown after **Countries of Operation**.
   * **Agent Type** shows **Preferred Agent** or **Charterer's Agent**. **Primary Country** shows the country that is marked as the agency's primary country.
   * Both columns are shown by default. In the **Agency** view both columns are included in the **Show/Hide**, **Reorder** and **Add Filter** functions of the listing, like the other columns: they can be hidden and shown, moved to another position, and used as filters (Agent Type: **Preferred Agent** or **Charterer's Agent**; Primary Country: a country).
   * In the **Port** and **Country** views the sub-list shows both columns as well, like the other columns of the agency listing. The sub-list of the Port view has no **Ports** column and the sub-list of the Country view has no **Countries of Operation** column, as today.
   * The values of existing agencies are the ones set by the agent record story: **Preferred Agent** for Agent Type, and the first Country block as the primary country.

3. **Group button: All, Preferred Agent, Charterer's Agent**

   * A second group button is added next to the existing one (Country, Agency, Port), in all three views. It has three options: **All**, **Preferred Agent** and **Charterer's Agent**.
   * **All** is the default: every time the Port Agency listing is opened, it opens on **All**, so nothing is hidden.
   * It filters by the **Agent Type** of the agency:
     * **Agency view:** only the agencies of the selected type are listed.
     * **Port and Country views:** under each port or country, only the agents of the selected type are listed, and a port or country that has no agent of that type is hidden.
   * The selected option stays when the user switches between the Agency, Port and Country views.
   * It works together with the search box. In the Agency view it also works together with **Add Filter**; if both are used, both apply.
   * Choosing **All** shows the full list again.

4. **Country view: the country's preferred agent is listed first and highlighted**

   * In the sub-list of each country, the agency that is the **preferred agent for that country** (the **Preferred agent for this country** setting of the agent record story) is listed **first** and its row has a **light green** background. The other agencies keep their current order.
   * An agency that operates in several countries is light green only under the country it is the preferred agent of. Under its other countries it looks like any other row.
   * A country with no preferred agent is shown as it is today.
   * The highlight is **colour only**, with no label or tag. It is **read-only**: the preference is set in the Country block of the agency, not in the listing.

5. **Port view: the preferred agents of the port are listed first and highlighted**

   * In the sub-list of each port, the agents that are preferred **for that port** are listed **first** and their rows have a **light green** background:
     1. the Port's own **Preferred Port Agent** (Settings → Ports), first,
     2. then the **preferred agent of the country** of the Port, if that agency has the Port among its Serviceable Ports.
   * It is the same rule as in the Port Agent dropdown of the Fixture (agent record story, AC 6). If both are the same agency, it is shown once. The other agencies keep their current order.
   * A port with no preferred agent is shown as it is today.
   * The highlight is **colour only** and **read-only**, as in the Country view.

---

#### **Scope:**

| **Area** | **Change** |
| --- | --- |
| Port Agency listing → group button | Order changes to **Country, Agency, Port**; opens on **Country** |
| Port Agency listing → Agency view | New columns **Agent Type** and **Primary Country**, with Show/Hide, Reorder and Add Filter |
| Port Agency listing → Port and Country views | Sub-lists show the two new columns |
| Port Agency listing → all three views | New group button **All / Preferred Agent / Charterer's Agent**, opening on All |
| Port Agency listing → Country view | The country's preferred agent listed first, light green row |
| Port Agency listing → Port view | The port's preferred agents listed first, light green rows |

---

#### **Out of Scope:**

* Setting or changing the preferred agent, the primary country or the Agent Type from the listing. They are set in the agency overlay (agent record story).
* **Add Filter** in the Port and Country views. They keep the search box and the new group button.
* A **Preferred** label or tag on the highlighted rows, country flags, and renaming the module.
* Highlighting rows in the Agency view.
* The Add Port Agency button: it is already shown in all three views.
* The rating columns and ratings: they are already in the listing.
* The Port Agent dropdown in the Fixture (agent record story) and in the Voyage port call (separate story), and the Port Agent field of the Inquiry (hidden this sprint).
* The mandatory agent rating after every port call (separate story).
* Loading the agent data from the Excel file into COEMS (a separate data task).
