# Inquiry - Suggested Port Expenses

As a user,
I want to see suggested Port Expenses amounts as three ready-to-select lines under the Port Expenses line of an Inquiry, in the add overlay and in the edit overlay, wherever the Inquiry is opened,
So that I can select a realistic rate based on what similar past port calls actually cost, instead of typing a guess.

> This story replaces the earlier version of "Inquiry - Suggested Port Expenses", in which the options were shown in a list that opened from the yellow info icon. The options are now three lines under the Port Expenses line, and the story now also covers the edit overlay and the "Intended Vessel Type" field. The rules that did not change (port operation, vessel type, port days, confidence, data) are kept as they were.

## Acceptance Criteria

### Intended Vessel Type is always shown

1. In the add overlay, "Intended Vessel Type" should be removed from the "Add Fields" list and should always be shown, as the first field of the "Chartering" section (above "Assigned Office", and above "Intended Vessel" when that field has been added). This applies wherever the add form of the Inquiry is shown, for example the Inquiry panel of the Smart Inbox.
2. The "Add Fields" list should then contain only: Commission, Cargo Description, Cargo Dimensions, Intended Vessel, Port of Loading and Port of Discharge. "Intended Vessel" stays an optional field and is not used for the suggestions. "Intended Vessel Type" should not be mandatory: the inquiry can be saved without it (see the Vessel type section for what the suggestion uses then).
3. Nothing changes for existing inquiries and for the edit overlay: a saved intended vessel type stays as it is, an empty one is shown empty and can be filled, and in the edit overlay the field stays in the "Chartering" tab.

### Where the suggestions are available

4. The suggestions should be available in the add overlay and in the edit overlay of the Inquiry, in every place where one of them is opened, for example:

   | Where the Inquiry is opened | Overlay |
   |---|---|
   | Inquiry listing, "New Inquiry" button | Add overlay ("New Inquiry from Email") |
   | Inquiry listing, a row of the list | Edit overlay |
   | Smart Inbox, Inquiry panel of an email (AI-created tab, manual tabs before "Create Inquiry") | Add form |
   | Smart Inbox, Cargo Number link of a created Inquiry | Edit overlay |
   | Any other place in any module where the Inquiry is opened in the Inquiry overlay | Add or edit overlay |

   The suggestions should be available in all the overlays of the Inquiry, wherever and from whichever module they are opened. The behaviour is the same everywhere, also for an Inquiry that the AI created from an email. It is not set up separately for each place.
5. The icon, the three lines and the values that the suggestion uses are in these places:
   - Add overlay: the icon and the three lines are in the "Income/Expense" table of each port card (Port of Loading and Port of Discharge). The planned port days are the "Port working days" quantity of the same port card. The vessel type is the "Intended Vessel Type" of the Chartering section.
   - Edit overlay: the icon and the three lines are on the Port Expenses line of the port in the "Accounting Details" table of the "Accounting" tab, where each port is a group (the Cost Category column shows the port) with its own default lines. The planned port days are the "Port working days" quantity of the same port in the "Loading/Discharging Days" table of the "Port Calls" tab. The vessel type is the "Intended Vessel Type" of the "Chartering" tab.
6. The values that are shown in the inquiry at that moment should be used. When the user changes the vessel type or the port days in another tab of the edit overlay, the "Accounting" tab should use the new value the next time it is shown.
7. The icon and the lines should be shown only when the user can edit the Rate of the Port Expenses line. Whenever the Rate cannot be edited (for example the user has no edit right, or the inquiry is in the Trash), they should not be shown.

### Port Expenses line and the yellow info icon

8. The three Income/Expense lines of a port (Stevedoring expenses, Lashing/welding gang expenses and Port Expenses) should still be created as today: when a port is selected in the add overlay, and as the default lines of each port in the edit overlay. A yellow info icon should be available in the Rate column of the "Port Expenses" line only, not on the other two lines.
9. The suggestion is for the total Port Expenses of one port call. When a port has more than one "Port Expenses" line, only the first one gets the icon and the three lines. When a port has no "Port Expenses" line (for example the user removed it), no icon and no lines are shown for that port. The "Port Expenses" line can be at any position in the lines of its port (for example the last line in the "Accounting Details" table); the three lines are always directly under it.
10. The icon and the three lines should be shown only when a suggestion is available for the port, the operation and the vessel type of the inquiry (see the Port operation and Vessel type sections). They should not be shown when the port has no past call with an actual Port Expenses bill for the operation, when the vessel type is not supported, or when the suggestion cannot be loaded or takes too long. The user should still be able to enter the Rate as before, and the overlay should not be blocked or slowed down.
11. The icon is the switch for the three lines: when the user clicks it the lines are shown under the Port Expenses line, and when the user clicks it again they are hidden. It should be reachable and usable with the keyboard (Enter or Space) and should tell a screen reader whether the lines are shown or hidden.

### The three suggestion lines

12. When a suggestion is available, the system should show three suggestion lines directly under the Port Expenses line (the default line from COEMS), before the next line of the table. There should always be three lines, in this order: "Port Expense - Typical (Median)", "Port Expense - High (P80)" and "Port Expense - Last Call". The Last Call line should also be shown when its amount is the same as the Typical amount.
13. The three lines should be shown by default in these cases:
    - in the add overlay, when a port is selected or changed, and when a suggestion becomes available again (for example when the vessel type is changed to a supported type);
    - in the edit overlay, when the overlay is opened and the Rate of the Port Expenses line is empty or 0;
    - in the edit overlay, when a suggestion becomes available again (for example the vessel type is changed to a supported type in the "Chartering" tab).

    When the Port Expenses line already has a Rate in the edit overlay, the lines should stay hidden when the overlay is opened, until the user clicks the icon. Changing to another tab of the edit overlay and coming back should not change whether the lines are shown or hidden.
14. Every line should show: its name, an info icon, the amount and a "Select" button. The amount should be in line with the Rate column. The info icon should show the justification of the line (see the Justification section).
15. Above the three lines a heading should show:
    - the title "Suggested Port Expenses" followed by the port name and the operation, for example "Rostock - Loading";
    - the confidence "High", "Medium" or "Low" and, for "Low", a "Low confidence" tag (see the Confidence section);
    - the basis of the suggestion: the number of past calls used, the port days of those calls as a range (for example "2.0-5.5 days"), the period of those calls (for example "Mar 2024 - Jul 2026") and the vessel scope (see the Vessel type section). When the port days of the calls are not recorded, "port days not recorded" should be shown;
    - the typical range, for example "Typical range $22,700 - $25,800";
    - the warning "Planned stay is outside the stays seen in past calls" when it applies (see the Port days section);
    - a short text saying that "Select" uses the amount as the Rate of the Port Expenses line above and that the Rate can still be changed afterwards.
16. The amounts should be worked out as follows:
    - Typical (Median): the amount in the middle of the bills of the similar past calls, which means half of the bills were lower and half were higher. Every past call counts the same.
    - High (P80): the amount that 8 in 10 of the similar past calls cost or less.
    - Last Call: the final bill of the most recent similar call.
    - All amounts should be rounded to the nearest 100 when they are 10,000 or more, to the nearest 50 when they are 1,000 or more and to the nearest 10 when they are lower.
17. The three lines are for selection only. They are not Income/Expense lines. They should not be saved as lines of the inquiry, should not be counted in the subtotal or in the total Income Expense, should not appear in any report or export, and should not have Terms, Qty or Amount columns or a delete (x) icon. The only action on them is "Select".

### Selecting an amount

18. The system should never fill the Rate by itself. The Rate should be filled only when the user clicks "Select" on one of the three lines, and it should stay editable after it is filled.
19. When the user clicks "Select", the amount of that line should appear in the Rate column of the Port Expenses line, the Qty should stay 1, the Amount of the line should be recalculated, the Terms should not change, the three lines should be hidden and the focus should go back to the yellow icon.
20. When the user has already entered a Rate, it should not be changed unless the user clicks "Select". "Select" on a Port Expenses line that already has a Rate, or on another line later, should replace the Rate without a confirmation, and the "Current selection" badge should move to that line.

### Current selection

21. When the three lines are shown again (with the yellow icon), the line that was selected last should show a "Current selection" badge. Only one line can have the badge, and only on the Port Expenses line of its own port. A line with the badge should not show the "Select" button, unless its figure has changed (see point 22).
22. When the figures of the lines have changed after the selection (see the Figures change section), the badge should stay on the same line. The line should also show the text "Figures changed since you selected this. The Rate still shows {rate}." ({rate} is the amount that was filled when the user clicked "Select") and the "Select" button, so that the user can take the new figure.
23. The selection (the line selected and the amount that was filled) should be saved with the inquiry. When the inquiry is closed and opened again, the badge should still be shown. The badge should be removed when the user changes the Rate by typing and when the Port Expenses line is deleted.

### When the figures change

24. The suggestion should be worked out again when the port, the operation, the intended vessel type of the inquiry or the "Port working days" quantity is changed. When the three lines are shown, they should show the new figures as soon as the change is made. When they are hidden, they should show the new figures the next time the user shows them.
25. A change should never change the Rate (it changes only when the user clicks "Select") and should not show or hide the three lines, except as described in point 13.
26. When there is no suggestion for the new port, operation or vessel type, the icon and the three lines should be removed and the Rate should stay as it is. When a suggestion is available again, the icon is shown again, and the badge when the selection is still saved. When a port is removed, its lines are removed with it. When the Port Expenses line is deleted, its icon and its three lines are removed.
27. Each port has its own Port Expenses line, its own icon, its own three lines and its own selection. A change at one port should not change another port. The same port in two cards (for example as loading port and as discharge port) is two separate suggestions.

### Port operation (L / D)

28. The suggestion should be based on the operation of the port: Loading (L) for a port of loading and Discharge (D) for a port of discharge. Only the past calls with the same operation at the same port should be used.
29. A past loading or discharge call at which bunkering was also done should be counted as a loading or discharge call. No suggestion should be given for bunkering stops, canal passages, ballast stops and other port calls.

### Vessel type

30. The suggestion should be based on the intended vessel type of the inquiry. The "Intended Vessel" (the vessel name) should not be used. When the inquiry has no intended vessel type, the suggestion of the UHL F900 Ecolifter group should be used.
31. The vessel types UHL 900 ECO MG, UHL 900 ECO MG 4,5m, UHL 900 ECO TTS and UHL 900 ECO TTS 6m should be treated as one group, the UHL F900 Ecolifter. The past calls of all four types should be used together. A vessel type should get its own suggestion only where its own past calls predicted its bills clearly better than the calls of all four types together. The vessel scope in the basis should then show the vessel type, for example "UHL 900 ECO MG vessels". Otherwise it should show "UHL F900 Ecolifter vessels (all types)". For all other vessel types no suggestion should be given and the icon should not be shown.

### Port days

32. The "Port working days" quantity of the Loading Days / Discharge Days section (in the edit overlay the "Loading/Discharging Days" table of the "Port Calls" tab) should be used as the planned port days. When no port days are entered, the suggestion without any port days adjustment should be shown.
33. The planned port days should change the amounts as follows:
    - At a port where the past calls show that long stays cost clearly more, a planned stay of 8 days or more should be based only on the past calls with a stay of 8 days or more. A planned stay below 8 days should be based only on the past calls with a stay below 8 days, except as described in the third bullet.
    - At a port where the bill clearly rises with the length of the stay, the amounts should follow the planned port days. The planned days should never be taken beyond the shortest and longest stay of the past calls.
    - When no past call had a stay between the longest normal stay and 8 days (for example 7 days at Rostock for loading), the amounts should be halfway between the normal-stay and the long-stay calls, the confidence should be "Low" and the justification should say so.
    - When the planned port days are outside the port days of the past calls, the warning "Planned stay is outside the stays seen in past calls" should be shown in the heading of the three lines.

### Confidence and age of the data

34. The confidence should depend on the number of past calls used: 1 or 2 past calls is "Low", 3 or 4 is "Medium" and 5 or more is "High". A suggestion that is based on only 1 or 2 past calls should also have the text "Treat this as a rough guide" in the justification. A suggestion with the confidence "Low" should show a "Low confidence" tag next to the confidence in the heading.
35. When the last past call is older than 18 months, the justification should say "Based on older data" with the month of the last call.

### Justification (info icon of each line)

36. When the user clicks the info icon of a line, a small box should open next to the icon with the title "How we calculated it" and the justification of that line. The box should close when the user clicks outside it, clicks the icon again or presses Esc. Only one box can be open at a time. The box should stay inside the screen.
37. The justification of each line is created from the fixed text below. The text is fixed.

    **Typical (Median)**

    Normal (3 or more past calls):
    Median (middle value) of {n} past {operation} calls at {port} by {scope}.

    Added after the first sentence when it applies:
    - Calls with stays under 8 days only: "Based on calls with stays under 8 days."
    - Adjusted for the planned days: "Adjusted for the planned stay of {days} days."

    Planned stay of 8 days or more at a port with a long-stay effect:
    Median (middle value) of the {k} past {operation} calls at {port} with stays of 8 days or more, by {scope}.

    Planned stay with no history (see point 33):
    No past calls at {port} had a stay between {x} and 8 days, so this is halfway between the normal-stay and long-stay calls. Low confidence.

    Only 1 or 2 past calls (see point 34):
    Based on only {n} past {operation} call(s) at {port} by {scope} (last bill {last}). Treat this as a rough guide.

    **High (P80)**

    Normal:
    80th percentile (P80) of the same {n} past {operation} calls: 8 in 10 of them cost this or less. Use it for a cautious estimate.
    (followed by the two added sentences of the Typical line when they apply)

    Planned stay of 8 days or more at a port with a long-stay effect:
    80th percentile (P80) of the {k} past {operation} calls with stays of 8 days or more: 8 in 10 of them cost this or less.

    Planned stay with no history:
    Upper end of the long-stay calls at {port}: 8 in 10 of them cost this or less (80th percentile, P80).

    Only 1 or 2 past calls:
    Only {n} past call(s) to go on, so treat this as a rough guide. (added after the first sentence)

    **Last Call**

    Final bill of the most recent {operation} call at {port} by {scope}: {vessel}, voyage {voyage}, {date}, {call days} days. It is the actual amount of that one call and is not adjusted for the planned stay.

    **Added to all three lines when it applies**

    Older data (see point 35): Based on older data (last call {month}).
    Last sentence: Rounded to the nearest {rounding}.

38. A word in curly brackets is a placeholder. It should be replaced with the value of the suggestion when the justification is created. A sentence whose placeholders are all empty should be left out of the justification.
    - {n} the number of past calls used
    - {k} the number of past calls with a stay of 8 days or more
    - {operation} "loading" or "discharge"
    - {port} the name of the port
    - {scope} "UHL F900 Ecolifter vessels (all types)" or the vessel type followed by "vessels", for example "UHL 900 ECO MG vessels"
    - {last} the final bill of the last call, for example $24,600
    - {month} the month and year of the last call, for example Jul 2026
    - {days} the planned port days, for example 3
    - {x} the longest stay in days of the past calls with a stay below 8 days
    - {vessel}, {voyage} and {date} the vessel name, the voyage number and the date of the last call, for example "ADM ATLAS", "ATL 2603" and "13 Jul 2026"
    - {call days} the port days of the last call, for example 5.0, or "port days not recorded"
    - {rounding} "$100", "$50" or "$10" (see point 16)

### Data source and analysis

> The evidence behind these rules (a test on 292 completed voyages, where each past call was predicted from the earlier calls and compared with what it really cost) is in section 2 of `BRD/Inquiry_Port_Expense_Suggestions_BRD_v3.md`.

39. Source: the suggestions should be based on the past port calls of the UHL vessels in COEMS. Only completed voyages (status "Sail Completed" or "Finalized") should be used. Voyages in progress, Inquiries, Fixtures and Voyage Estimates should not be a source.
40. Amount of a past call: it should be the final (actual) Port Expenses bill (FDA) of that call. The estimate or proforma amount should never be used. Exact duplicate lines should be removed first. When a call has more than one bill, the bills should be added up. A call whose bill is blank or 1 or less should not be used. The amounts should be shown in the Base Currency of the inquiry, like the Income/Expense lines. A past bill in another currency should be converted with the original conversion rate of its voyage, before the amounts of the group are worked out.
41. The past calls should be put into groups by the port, the operation in port (see the Port operation section), the vessel scope (see the Vessel type section) and, at ports with a long-stay effect, by a stay below or of 8 days or more (see the Port days section). The port days of a past call are the days from its arrival to its departure (see Open points). The calls of one group are the "similar past calls" of this story.
42. For each group the system should work out Typical, High and Last Call as described in point 16 (Typical is the median, High is the 80th percentile of the same amounts) and the typical range of the heading, which is the 20th to the 80th percentile of the amounts of the group.
43. For each port the system should check on the past calls whether stays of 8 days or more cost clearly more, whether the bill clearly rises with the length of the stay, and whether the calls of one vessel type predicted its bills clearly better than the calls of all four types together. The check predicts each past call from the earlier calls and compares it with what the call really cost. The result is kept for each port and decides which rules of the Port days and Vessel type sections apply at that port. "Clearly" means a difference of at least 20%, based on at least 3 past calls in each group that is compared: for the long-stay effect and for the rise with the stay, the bills of the longer stays are at least 20% higher than the bills of the shorter stays; for the vessel type, the typical error of its own calls is at least 20% lower than the typical error of all four types together (the typical error is the middle value of the differences between what was predicted and what the calls really cost).
44. The suggestions should be prepared in advance from the past calls and refreshed on a fixed schedule (to be fixed by the team, for example every night), so that the overlay is not slowed down. A voyage that is completed since the last refresh is included at the next refresh. A suggestion should not change while the overlay is open because of this refresh. Changes caused by the user (see the Figures change section) are not affected.

### History and tracking

45. When the user clicks "Select", the change of the Rate should be recorded in the history of the Inquiry like any other change of the Rate. The three suggestion lines themselves should not be recorded in the history.
46. The system should record when the user shows the three lines with the yellow icon and when "Select" is used. For both the system should record the inquiry, the port, the operation, the vessel type and the planned port days. For "Select" it should also record the line that was used (Typical, High or Last Call), the suggested amount and the Rate that is finally saved on the line. Showing the lines by default (see point 13) should not be recorded as the user opening them.

## Examples

- Rostock, loading, 3 planned days: Typical $24,100, High $25,800, Last Call $24,600. Range $22,700 - $25,800. Confidence High.
- Rostock, loading, 7 planned days: Typical $29,500, High $41,500, Last Call $24,600. Confidence Low (see point 33).
- Rostock, loading, 8 planned days: Typical $34,900, High $41,500, Last Call $24,600. Based on past calls of 8 days or more (4 calls). Confidence Medium.
- Rostock, discharge, 2 planned days: Typical $19,000, High $19,600, Last Call $19,000 (the Last Call line is shown even though it is the same as Typical). Confidence High.
- Port with only 1 past call, for example Able Seaton, loading: Typical $41,200, High $51,100, Last Call $41,200. Confidence Low, "Treat this as a rough guide".
- Aabenraa, loading: no past call, so no icon and no lines.
- Rostock, loading, with a vessel type outside the UHL 900 ECO group (for example Panamax): no icon and no lines. The Rate that was entered earlier stays.
- Selecting (add overlay): Rostock, loading, 3 planned days. The three lines are shown. The user clicks "Select" on "Port Expense - Typical (Median)": the Rate becomes 24,100, the Amount $24,100 and the lines are hidden. The user clicks the yellow icon: the three lines are shown again and Typical has the "Current selection" badge. The user changes the planned days to 12: Typical becomes $34,900 and High $41,500, the badge stays on Typical with the text "Figures changed since you selected this. The Rate still shows $24,100." and the Rate stays 24,100 until the user clicks "Select" on Typical.
- Edit overlay: an Inquiry with a loading port Rostock and a discharge port Rotterdam. In the "Chartering" tab the intended vessel type is UHL 900 ECO MG. In the "Port Calls" tab the Port working days are 3 for Rostock. In the "Accounting" tab the Port Expenses line of Rostock and the Port Expenses line of Rotterdam each have their own icon and their own three lines. When the user clicks "Select" on a line at Rostock, only the Rate of the Rostock Port Expenses line changes.
- Edit overlay, saved Rate: an Inquiry that was saved with a Rate of 24,100 that was selected from Typical. When the Inquiry is opened, the lines are hidden. When the user clicks the yellow icon, Typical shows "Current selection".

## Not in this user story

- Suggestions for "Stevedoring expenses" and "Lashing/welding gang expenses"
- Suggestions for bunkering stops, canal passages, ballast stops and other port calls
- Vessel types other than the UHL 900 ECO group
- Cargo type
- Using the "Intended Vessel" (the vessel name) for the suggestion
- Filling the Rate automatically without the user's click
- Port expense lines of the Fixture, the Voyage Estimate and the Voyage (only the Inquiry overlays are covered)
- The "Cargo Income/Expense" table of the add overlay and the Freight Charge line of the edit overlay
- Making "Intended Vessel Type" a mandatory field

## Open points to confirm

None at the moment.
