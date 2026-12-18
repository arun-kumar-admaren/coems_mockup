#### **USER Story:**

**As an** operator working on a Voyage or a Voyage Estimate,
**I want** the **Port Agency** dropdown of a port call to show the preferred agent of the port and of the country first, under a **Preferred** heading,
**So that** I pick the agent we normally use for that port quickly, before the other agencies.

> Raised after the UHL meeting of 17 November 2026 (agent database, section 9.3 of the minutes, ticket COEMS-25156). It builds on the **Preferred Port Agent** story (one preferred agent per Port, Settings → Ports) and on the story **Port Agency - agent record updates**, which adds the **Preferred agent for this country** setting and defines which agents are preferred for a port (AC 6, for the Fixture). This story brings the same rule to the Voyage and to the Voyage Estimate. Checked on the testing environment (`coems.testing.admaren.org`):
> * **Voyage:** a port call is opened from the Itinerary, and its **Port Call** tab has the **Port Agency** field, a dropdown with a search ("Type to search"). Today it has two groups, **Agencies in the port** and **Agencies in the country**, and no Preferred group.
> * **Voyage Estimate:** a port call is opened from the Itinerary of the estimate, and its **Port Call** tab has a **Port Agency** dropdown with the same search. Today it is **one list without group headings**: first the agencies in the port, then the agencies in the country, in the same order as in the Voyage. The same tab also has a **Primary Port Agency** field, which is not part of this story.
> * In both, the fields save automatically ("Changes save automatically"). The operator picks the agent here, and in the Voyage the Port Agent Rating of the port call is for the agent picked here.

---

#### **acceptance criteria:**

1. **A Preferred group at the top of the Port Agency dropdown**

   * In the **Port Call** tab of a port call of a **Voyage** and of a **Voyage Estimate**, the **Port Agency** dropdown gets a new group **Preferred**, shown **above** the rest of the list. The agents under it are worked out for the port call's **Port**:
     1. The Port has a **Preferred Port Agent** (Settings → Ports): that agent is shown under Preferred.
     2. The **country of the Port** has a preferred agent (**Preferred agent for this country**, set in the Country block of the Port Agency) and that agency has the Port among its Serviceable Ports (including a Country block with All Ports ticked): that agent is **also** shown under Preferred.
   * When both exist, **both** are under Preferred, with the **Port's own Preferred Port Agent first** and the country's preferred agent after it. When the Port has no Preferred Port Agent, only the country's preferred agent is under Preferred. When neither exists, there is **no Preferred heading** and the dropdown looks as it does today.
   * If the Port's Preferred Port Agent and the country's preferred agent are the **same agency**, it is shown once.
   * The country of the Port is the **Country** of the Port in Settings → Ports.
   * The country's preferred agent is **not copied** into the Preferred Port Agent field of the Ports. It is worked out each time the dropdown is opened.

2. **The rest of the list stays as it is**

   * **Voyage:** the groups **Agencies in the port** and **Agencies in the country** keep their content and their order.
   * **Voyage Estimate:** the agencies below Preferred stay in the same order as today, in one list, and no group headings are added to them.
   * An agent shown under **Preferred** is **not repeated** further down the list.
   * A country's preferred agent that does **not** have the Port among its Serviceable Ports is **not** shown under Preferred. It appears in the dropdown where it appears today.

3. **Choosing an agent works as today**

   * Selecting an agent, searching with "Type to search" and the automatic saving work as they do today, whichever group the agent is picked from. The search also finds the agents under **Preferred**.
   * No agent is selected automatically: the operator still picks the agent.
   * Port calls that already have a Port Agency keep it. Nothing is changed on existing port calls.
   * In the Voyage, once an agent is selected, the Rating tab of the port call works as today (Port Agent Rating for the selected agent).

---

#### **Scope:**

| **Area** | **Change** |
| --- | --- |
| Voyage → port call → Port Call tab → Port Agency dropdown | New **Preferred** group above Agencies in the port and Agencies in the country |
| Voyage Estimate → port call → Port Call tab → Port Agency dropdown | New **Preferred** group above the list of agencies |
| Settings → General → Ports, Port Agency → Country block | Unchanged; they only supply the preferred agents |

---

#### **Out of Scope:**

* Setting the preferred agent of a Port or of a country. It is done in Settings → Ports and in the Country block of the Port Agency (separate stories).
* The Port Agent dropdown in the Fixture (Port Agency - agent record updates story) and the Port Agent field of the Inquiry (hidden this sprint, separate story).
* The **Primary Port Agency** field in the Port Call tab of the Voyage Estimate.
* Any other place that has a Port Agent or Port Agency field, such as DA Desk and Claims.
* Adding group headings to the rest of the list in the Voyage Estimate, or changing the names or content of **Agencies in the port** and **Agencies in the country** in the Voyage.
* Showing the Agent Type or the primary country in the dropdown, or marking Preferred agents with a colour or a label.
* Stopping a Charterer's Agent from being chosen or from being shown under Preferred.
* Selecting the preferred agent automatically on a port call.
* The mandatory agent rating after every port call (separate story).
