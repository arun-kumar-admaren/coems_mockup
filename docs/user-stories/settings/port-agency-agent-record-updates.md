#### **USER Story:**

**As a** user maintaining Port Agencies and a Chartering user working on a Fixture,
**I want** to mark an agency as the preferred agent of a country, mark its primary country, say whether it is a Preferred Agent or a Charterer's Agent, and see the country's preferred agent under Preferred next to the Port's own preferred agent,
**So that** the agent we normally use in a country is easy to pick, and the agents nominated by the charterer are kept apart.

> Raised after the UHL meeting of 17 November 2026 (agent database, section 9.3 of the minutes, ticket COEMS-25156). It builds on the two stories already on the testing environment: **Preferred Port Agent** (one preferred agent per Port, with the Preferred and Related groups in the Port Agent dropdown of the Fixture) and the **Port Agency listing group view** (Agency, Port and Country). Checked on the testing environment (`coems.testing.admaren.org`), in the **Add** and the **Edit** overlay of the Port Agency. This story covers the agency record and the Port Agent dropdown of the **Fixture**. The Port Agent field of the Inquiry is not part of it: it is hidden in this sprint, in a separate story. The changes to the listing (new columns, the Agent Type group button, light green rows, opening on Country) are in a separate listing story.

---

#### **acceptance criteria:**

1. **Agent Type: Preferred Agent or Charterer's Agent**

   * In the Port Agency overlay (Add and Edit), Details tab, **Agency Information** section, a new dropdown **Agent Type** is added below **Port Agency Name**.
   * It has two options: **Preferred Agent** and **Charterer's Agent**. One of them is always selected; the field cannot be cleared.
   * The Agent Type belongs to the **agency as a whole**. An agency has one Agent Type, not one per country or port.
   * A new Port Agency starts with **Preferred Agent**. All existing Port Agencies are set to **Preferred Agent**.
   * It is saved with the agency and shown in the agency's read view (label : value) under **Name**. It can be changed at any time.
   * The Agent Type is **information only**. It does not change the preferred settings (AC 2), the Preferred Port Agent of a Port, the Port Agent dropdown in the Fixture, ratings or the blacklist, and it does not change any Inquiry, Fixture, Voyage or rating that already uses the agency.

2. **"Preferred agent for this country" in each Country block**

   * In the Port Agency overlay (Add and Edit), Details tab, each **Country block** of an agency (the block with Country, the **All Ports** checkbox, called **Select all ports** in the Edit overlay, and Serviceable Ports) gets a new checkbox **Preferred agent for this country**, placed below Serviceable Ports.
   * It is set **per Country block**, that is per agency and country. An agency that operates in several countries can be the preferred agent of one country and not of another.
   * It can be set on **any** Country block, whether **All Ports** is ticked or only some ports are selected. When only some ports are selected, the agent is shown as preferred only at the ports it operates at (AC 6).
   * It is **not mandatory** and is **off** by default, for all existing agencies and Country blocks and for every Country block added later.
   * It is saved in the same way as the other fields of the Country block: with **Save Country** in the Edit overlay, and with the agency's **Save** in the Add overlay. In the read view of the Country block (Edit overlay), **Preferred agent for this country** is shown as the same checkbox, ticked or unticked, and it can be changed only in the edit form.
   * Turning the setting off leaves the country with no preferred agent.

3. **One preferred agent per country**

   * A country has **at most one** preferred agent, and the setting works separately for each country.
   * When the user confirms a Country block with **Preferred agent for this country** ticked (**Save Country** in the Edit overlay, the ✓ in the Add overlay) and the country already has a preferred agent, a message names the current agent (for example "<Agency> is already the preferred agent for <Country>. Replace it?").
   * **Confirming** makes this agency the preferred agent of the country and removes the setting from the previous agency.
   * **Cancelling** leaves the current preferred agent as it is, and the Country block stays open so the user can untick the checkbox or change something else.
   * The check is made each time a Country block is confirmed with the checkbox ticked, also when the Country of the block has been changed.

4. **The preferred setting is cleared when the agent no longer fits the country**

   * If the **Country block is removed** from the agency, or the agency is **deleted**, the **preferred setting for that country is cleared automatically**. The country then has no preferred agent, and the Port Agent dropdown of its ports follows AC 6 without it.
   * Changing the agency's **Serviceable Ports** in that country does **not** clear the setting. The agent is shown as preferred only at the ports it still operates at (AC 6).
   * Port Agent values already saved on existing Inquiries and Fixtures are not changed.

5. **Primary country for an agency that operates in several countries**

   * In the Port Agency overlay (Add and Edit), Details tab, each **Country block** gets a new checkbox **Primary country**, placed below **Preferred agent for this country**.
   * An agency has **exactly one** primary country. At least one Country block is always there, because the overlay requires it ("Please add at least one country"). The first Country block added to a new agency becomes its primary country automatically.
   * Ticking **Primary country** on another block makes that block the primary country and removes it from the previous one. The primary country cannot be unticked on its own; to change it, the user ticks another block.
   * If the primary Country block is removed and other blocks remain, the **first remaining** block becomes the primary country.
   * For all existing agencies, the Country block shown **first** becomes the primary country. They can change it afterwards.
   * It is saved in the same way as the other fields of the Country block (AC 2). In the read view of the Country block, **Primary country** is shown as the same checkbox, ticked or unticked, and it can be changed only in the edit form.
   * The primary country is **information only**. It does not change the preferred settings (AC 2) or the Port Agent dropdown.

6. **Port Agent dropdown in the Fixture: the country's preferred agent under Preferred**

   * Everywhere the **Port Agent** dropdown of a Port of Loading / Port of Discharge in the Fixture shows the **Preferred** and **Related** groups, the agents under **Preferred** are worked out **for each port row separately**:
     1. The Port has a **Preferred Port Agent** (Settings → Ports): that agent is shown under Preferred, as today.
     2. The **country of the Port** has a preferred agent (AC 2) and that agency has the Port among its Serviceable Ports (including a Country block with All Ports ticked): that agent is **also** shown under Preferred.
   * When both exist, **both** are under Preferred, with the **Port's own Preferred Port Agent first** and the country's preferred agent after it. When the Port has no Preferred Port Agent, only the country's preferred agent is under Preferred. When neither exists, there is **no Preferred heading** and the list shows only Related, as today.
   * If the Port's Preferred Port Agent and the country's preferred agent are the **same agency**, it is shown once.
   * The country of the Port is the **Country** of the Port in Settings → Ports.
   * An agent shown under Preferred is **not repeated** under Related.
   * If the country's preferred agent does **not** operate at the Port, it is not listed for that port at all, the same as any other agency that does not operate there.
   * The country's preferred agent is **not copied** into the Preferred Port Agent field of the Ports. It is worked out each time the dropdown is opened, so Settings → Ports stays as it is.
   * Selecting an agent works as it does today, whichever group it is picked from.

---

#### **Scope:**

| **Area** | **Change** |
| --- | --- |
| Port Agency → Add and Edit overlay → Details → Agency Information | New dropdown **Agent Type** below the name; shown in the read view |
| Port Agency → Add and Edit overlay → Details → Country block (edit and read view) | New checkboxes **Preferred agent for this country** (one agency per country) and **Primary country** (one per agency) |
| Fixture → Port Agent dropdown (Port of Loading / Port of Discharge) | **Preferred** also shows the country's preferred agent, after the Port's own Preferred Port Agent |
| Settings → General → Ports | Unchanged; the Preferred Port Agent field stays the most specific setting |

---

#### **Out of Scope:**

* The Port Agency listing: the new Agent Type and Primary Country columns, the Agent Type group button, the light green rows, listing the preferred agent first, and opening on Country (separate listing story).
* The mandatory agent rating after every port call (separate story).
* Setting the preferred agent from the listing. It is set in the Country block (AC 2) only; the listing shows it.
* Marking a Charterer's Agent on a single port call, Fixture or Voyage instead of on the agency.
* Showing the Agent Type or the primary country in the Port Agent dropdown of the Fixture, or in Voyage port calls, DA Desk and Claims.
* The Port Agent field of the **Inquiry**: it is hidden in this sprint (separate story), so nothing is changed there.
* The **Port Agency** dropdown of a Voyage port call (separate story).
* Stopping a Charterer's Agent from being chosen as a Preferred Port Agent or as the preferred agent of a country.
* Setting more than one preferred agent for a country, or blocking a second one (the user is asked to replace the current one, AC 3).
* Any change to the **Preferred Port Agent** field in Settings → Ports, or copying the country's preferred agent into it.
* A countries list or country master in Settings.
* Automatically selecting the preferred agent in the Port Agent field of a Fixture. The user still picks the agent.
* Loading the agent data (agents, countries, ports, Agent Type, primary country, ratings, blacklist) from the Excel file into COEMS (a separate data task).
* Renaming the Port Agency module and country flags (not part of this requirement).
* Paste-to-fill for creating agents (COEMS-25070) and the agents in the Handover (COEMS-24082).
* Any change to ratings, the blacklist, or how an agency's ports and points of contact are set.
