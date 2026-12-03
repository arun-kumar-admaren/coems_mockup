#### **Fixture Report - Additional Income and Additional Expense Columns**

**COEMS ID:** *(to be assigned)*

---

#### **USER Story:**

**As a User,**
**I want** the Fixture Report table to show the **Additional Income** and the **Additional Expense** of every fixture, in the fixture's own currency and converted into the report's currency
**So that** I can analyse the extra income and extra expense of each fixture next to its freight, in one currency, in the table, the charts and the pivot tables.

> Adds columns to **Fixture Report - Report Table Listing (COEMS-24520)**. That story, and every other Fixture Report story, stays as it is: the new columns follow the same rules as the other columns of the table.

---

#### **acceptance criteria:**

1. **Columns (added to the Report Table)**

   * The report adds **four columns** that are not in the Fixture List **Export All** (marked "new" below).
   * They are added at the **end of the table**, after **CONVERTED MANAGEMENT FEE**, in the order given. The table then has **86 columns** instead of 82.
   * They are part of **Select required columns** like every other column (all columns by default).
   * The existing **ADDITIONAL INCOME EXPENSE** column of the export (a list of IDs, for example [4582]) stays as it is.

   | **#** | **Column Title** | **Type** | **Value / Rule** |
   | --- | --- | --- | --- |
   | 83 | **ADDITIONAL INCOME** (new) | Number | The **total of all the Additional Income entries** saved on the fixture. In the row's **CURRENCY**, not converted. |
   | 84 | **ADDITIONAL EXPENSE** (new) | Number | The **total of all the Additional Expense entries** saved on the fixture, shown as a **negative number**. In the row's **CURRENCY**, not converted. |
   | 85 | **CONVERTED ADDITIONAL INCOME** (new) | Number | **ADDITIONAL INCOME** converted into the report's **Convert to** currency (see AC 3) |
   | 86 | **CONVERTED ADDITIONAL EXPENSE** (new) | Number | **ADDITIONAL EXPENSE** converted the same way (also a negative number) |

   The four added columns must be marked **"new"** in the column list and have a highlighted header.

2. **One value per fixture**

   * The table keeps **one row per fixture**. Which fixtures are rows does **not** change: it is decided only by **Based on** and the **Date Range**. A fixture is not left out because it has no Additional Income or Additional Expense.
   * **ADDITIONAL INCOME** must show **one value** for the fixture: the **sum of all its Additional Income entries**. **ADDITIONAL EXPENSE** must show the **sum of all its Additional Expense entries**, as a **negative number** (for example -4,000). The single entries are **not listed** in the table, only their total.
   * The entries are the **Additional Income / Additional Expense saved on the fixture in the database**, all in the **fixture's own currency** (the **CURRENCY** column of the row). The totals show the entries that are saved when the report is generated or refreshed.
   * A fixture with **no Additional Income entry** must show a **blank** in **ADDITIONAL INCOME** and in **CONVERTED ADDITIONAL INCOME**. The same applies to the expense columns (no Additional Expense entry: blank in **ADDITIONAL EXPENSE** and **CONVERTED ADDITIONAL EXPENSE**).

3. **Converted amounts**

   * The report has no conversion date of its own. Every fixture already has its own conversion currency and conversion date, so **CONVERTED ADDITIONAL INCOME** and **CONVERTED ADDITIONAL EXPENSE** must show the fixture's amount in the **Convert to** currency at the rate of **that fixture's own conversion date**, exactly as **CONVERTED GROSS FREIGHT** does. Two fixtures in one report can therefore use different rates.
   * An amount already in the **Convert to** currency must be shown unchanged.
   * A fixture with no usable rate or date must show a **blank** in the two converted columns, with no warning.
   * **ADDITIONAL INCOME**, **ADDITIONAL EXPENSE** and **CURRENCY** stay as saved on the fixture. Amounts in different currencies must not be added together: the converted columns are the ones to total.

4. **Real numbers**

   So that the columns can be summed or averaged in charts and pivot tables, the four columns must hold **real numbers**, not text.

   * **Number** columns are right-aligned and shown with thousands separators.
   * **Empty or unavailable data** must be shown as **blank**.

5. **Use of the columns in the report**

   The four columns must be available wherever the other columns of the table are available, with the **same behaviour as any other Number column**:

   * in **Show / Hide & Reorder**,
   * in the **table filters**,
   * as **Y-Axis** in the charts (**Sum** / **Average**) and as **Values** in the pivot tables (**Sum** / **Average**),
   * with **resizable column widths**, like the other columns.

6. **Refresh**

   **Refresh** must recalculate the four columns with the latest Additional Income and Additional Expense entries of the fixtures. Everything else about Refresh stays as in **Report Table Listing**.

---

#### **Application areas / In Scope Details:**

| **Area** | **Change** |
| --- | --- |
| Fixture Report → Reports tab, table | Four new Number columns at the end: **ADDITIONAL INCOME**, **ADDITIONAL EXPENSE**, **CONVERTED ADDITIONAL INCOME**, **CONVERTED ADDITIONAL EXPENSE**, marked **new**; the table has 86 columns |
| Fixture Report → Select required columns, Show / Hide & Reorder, table filters, charts, pivot tables | The four columns appear in the existing lists, with the Number-column behaviour |
| Report generation and Refresh (backend) | For each fixture, add up its saved Additional Income entries and its saved Additional Expense entries; convert both totals like CONVERTED GROSS FREIGHT |

**Historical Data Behaviour:** Not applicable. Fixture Report is a new type. The totals are calculated from the entries saved on each fixture when the report is generated or refreshed.

---

#### **Out of Scope:**

* Changing any other **Fixture Report** story (they are already implemented). Where they say the table has **82 columns**, or speak of the **four added columns** (LAYCAN START, LAYCAN END, CONVERTED GROSS FREIGHT, CONVERTED MANAGEMENT FEE), read the four columns of this story as added to them.
* Listing the single Additional Income / Additional Expense entries in the report.
* A **Net** column (income minus expense).
* Changing how Additional Income and Additional Expense are entered or saved on the fixture.

---

#### **To be confirmed:**

* **Decided 2026-12-03:** Additional Income and Additional Expense are saved per fixture in the database and are **summed into one value** per fixture; the report also needs the **converted** versions of both.
* **Decided 2026-12-03:**
  * **Entry currency:** all the entries of one fixture are in the **fixture's own currency**, so the entries are added up as they are and the total is converted once (AC 2, AC 3).
  * **Fixture with no entries:** the cell is **blank**, not 0 (AC 2). In charts and pivots, Average therefore leaves out the fixtures without entries.
  * **Expense sign:** the Additional Expense total, converted or not, is a **negative number** (AC 1, AC 2).
  * **Column names and position:** the four names in AC 1, at the end of the table, in that order.

---

#### **NON-Functional Requirements:**

To be defined with the Tech Leads.

| **Particulars** | **Name** | **Date** | **Comments** |
| --- | --- | --- | --- |
| Document Owner | Arun Kumar | 03-12-2026 | |
| Reviewed By | | | |
| Product Manager Signoff | | | |
