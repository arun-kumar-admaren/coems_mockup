# Inquiry - Suggested Port Expenses

As a user,
I want to see suggested Port Expenses amounts as three ready-to-select lines under the Port Expenses line of an Inquiry, in the add overlay and in the edit overlay, wherever the Inquiry is opened,
So that I can select a realistic rate based on what similar past port calls actually cost, instead of typing a guess.

> This story replaces the earlier version of "Inquiry - Suggested Port Expenses", in which the options were shown in a list that opened from the yellow info icon. The options are now three lines under the Port Expenses line, and the story now also covers the edit overlay and the "Intended Vessel Type" field. The rules that did not change (port operation, vessel type, port days, confidence, data) are kept as they were.

## Acceptance Criteria

### Intended Vessel Type is always shown

1. In the add overlay, "Intended Vessel Type" is an optional field today: it is shown only after the user chooses it in the "Add Fields" list. It should be removed from the "Add Fields" list and should always be shown.
2. It should always be shown in the place where it is shown today after it is chosen from the list: in the "Chartering" section, as the first field, above "Assigned Office" (and above "Intended Vessel" when that field has been added).
3. The "Add Fields" list should then contain only: Commission, Cargo Description, Cargo Dimensions, Intended Vessel, Port of Loading and Port of Discharge. "Intended Vessel" stays an optional field as today. It is not used for the suggestions (see the Vessel type section).
4. The field should not be mandatory. The inquiry can be saved without an intended vessel type (see the Vessel type section for what the suggestion uses then).
5. In the edit overlay, "Intended Vessel Type" is already shown in the "Chartering" tab, in the scope details next to Assigned Office, Person in Charge and Intended Vessel. This does not change.
6. Inquiries that already exist are not changed. A saved intended vessel type stays as it is. Where there is none, the field is shown empty and can be filled.
7. The same applies wherever the add form of the Inquiry is shown, for example the Inquiry panel of the Smart Inbox (AI-created tab and manual tabs): the field is always shown and is not in the "Add Fields" list.

### Where the suggestions are available

8. The suggestions should be available in the add overlay and in the edit overlay of the Inquiry, and in every place where one of these two overlays is opened. The behaviour is the same everywhere. It is not set up separately for each place.
9. The places are, for example:

   | Where the Inquiry is opened | Overlay |
   |---|---|
   | Inquiry listing, "New Inquiry" button | Add overlay ("New Inquiry from Email") |
   | Inquiry listing, a row of the list | Edit overlay |
   | Smart Inbox, Inquiry panel of an email (AI-created tab, manual tabs before "Create Inquiry") | Add form |
   | Smart Inbox, Cargo Number link of a created Inquiry | Edit overlay |
   | Another module that opens the Inquiry in the Inquiry overlay, for example an assigned Cargo in a Voyage Estimate or a Voyage, or a related Inquiry in a Legal Review | Edit overlay |

10. In the add overlay, the icon and the three lines are in the "Income/Expense" table of each port card (Port of Loading, Port of Discharge, bunkering stop). The planned port days are the "Port working days" quantity of the same port card. The vessel type is the "Intended Vessel Type" of the Chartering section.
11. In the edit overlay, the icon and the three lines are on the Port Expenses line of the port in the "Accounting Details" table of the "Accounting" tab, where each port is a group (the Cost Category column shows the port) with its own default lines. The planned port days are the "Port working days" quantity of the same port in the "Loading/Discharging Days" table of the "Port Calls" tab. The vessel type is the "Intended Vessel Type" of the "Chartering" tab.
12. The values that are shown in the inquiry at that moment should be used. When the user changes the vessel type or the port days in another tab of the edit overlay, the "Accounting" tab should use the new value the next time it is shown.
13. The icon and the lines should be shown only when the user can edit the Rate of the Port Expenses line. When the inquiry is read-only for the user (for example the user has no edit right, or the inquiry is in the Trash), the icon and the lines should not be shown.
14. An Inquiry that the AI created from an email, or that was created in any other way, gets the same behaviour. The system never fills the Rate by itself (see the Selecting an amount section).

### Port Expenses line and the yellow info icon

15. When a port is selected in the Port of Loading or Port of Discharge card of the add overlay (or in a bunkering stop), the three Income/Expense lines (Stevedoring expenses, Lashing/welding gang expenses and Port Expenses) should still be created automatically as today. In the edit overlay the default lines of each port are as today. This does not change.
16. A yellow info icon should be available in the Rate column of the "Port Expenses" line. It should not be shown on the "Stevedoring expenses" and "Lashing/welding gang expenses" lines. The suggestion is for the total Port Expenses of one port call, so when a port has more than one "Port Expenses" line only the first one gets the icon and the three lines. When a port has no "Port Expenses" line (for example the user removed it), no icon and no lines are shown for that port. The "Port Expenses" line can be at any position in the lines of its port (for example the last line, as it can be in the "Accounting Details" table); the three lines are always directly under it.
17. The icon should be shown only when a suggestion is available for the port, the operation and the vessel type of the inquiry (see the Port operation and Vessel type sections). When no suggestion is available the icon and the three lines should not be shown. This is the case when the port has no past call with an actual Port Expenses bill for the operation, or when the vessel type is not supported.
18. When the suggestion cannot be loaded or takes too long, the icon and the three lines should not be shown. The user should still be able to enter the Rate as before. The overlay should not be blocked or slowed down.
19. The icon is the switch for the three lines. When the user clicks it, the three lines should be shown under the Port Expenses line. When the user clicks it again, the three lines should be hidden.
20. The icon should be reachable and can be used with the keyboard (Enter or Space to show or hide the lines). It should tell a screen reader whether the lines are shown or hidden.

### The three suggestion lines

21. When a suggestion is available, the system should create the three suggestion lines by default and show them directly under the Port Expenses line (the default line from COEMS), before the next line of the table.
22. The three lines should be shown by default in these cases:
    - in the add overlay, when a port is selected or changed, and when a suggestion becomes available again (for example when the vessel type is changed to a supported type);
    - in the edit overlay, when the overlay is opened and the Rate of the Port Expenses line is empty or 0;
    - in the edit overlay, when a suggestion becomes available again (for example the vessel type is changed to a supported type in the "Chartering" tab).

    When the Port Expenses line already has a Rate in the edit overlay, the lines should stay hidden when the overlay is opened, until the user clicks the icon. Changing to another tab of the edit overlay and coming back should not change whether the lines are shown or hidden.
23. There should always be three lines, in this order: "Typical (Median)", "High (P80)" and "Last Call". The Last Call line should also be shown when its amount is the same as the Typical amount.
24. The lines should be named "Port Expense - Typical (Median)", "Port Expense - High (P80)" and "Port Expense - Last Call".
25. Every line should show: its name, an info icon, the amount and a "Select" button. The amount should be in line with the Rate column. The info icon should show the justification of the line (see the Justification section).
26. Above the three lines a heading should show:
    - the title "Suggested Port Expenses" followed by the port name and the operation, for example "Rostock - Loading";
    - the confidence "High", "Medium" or "Low" and, for "Low", a "Low confidence" tag (see the Confidence section);
    - the basis of the suggestion: the number of past calls used, the port days of those calls as a range (for example "2.0-5.5 days"), the period of those calls (for example "Mar 2024 - Jul 2026") and the vessel scope (see the Vessel type section). When the port days of the calls are not recorded, "port days not recorded" should be shown;
    - the typical range, for example "Typical range $22,700 - $25,800";
    - the warning "Planned stay is outside the stays seen in past calls" when it applies (see the Port days section);
    - a short text saying that "Select" uses the amount as the Rate of the Port Expenses line above and that the Rate can still be changed afterwards.
27. Typical (Median): the amount in the middle of the bills of the similar past calls, which means half of the bills were lower and half were higher. Recent calls should count more than old calls.
28. High (P80): the amount that 8 in 10 of the similar past calls cost or less.
29. Last Call: the final bill of the most recent similar call.
30. The amounts should be rounded to the nearest 100 when they are 10,000 or more, to the nearest 50 when they are 1,000 or more and to the nearest 10 when they are lower.
31. The three lines are for selection only. They are not Income/Expense lines. They should not be saved as lines of the inquiry, should not be counted in the subtotal or in the total Income Expense, should not appear in any report or export, and should not have Terms, Qty or Amount columns or a delete (x) icon. The only action on them is "Select".

### Selecting an amount

32. The system should never fill the Rate by itself. The Rate should be filled only when the user clicks "Select" on one of the three lines.
33. When the user clicks "Select", the amount of that line should appear in the Rate column of the Port Expenses line, the Qty should stay 1, the Amount of the line should be recalculated, the Terms should not change, the three lines should be hidden and the focus should go back to the yellow icon.
34. The Rate should stay editable after it is filled.
35. When the user has already entered a Rate, it should not be changed unless the user clicks "Select". When the user clicks "Select" on a Port Expenses line that already has a Rate, the Rate should be replaced without a confirmation.
36. When the user clicks "Select" on another line later, the new amount should replace the Rate and the "Current selection" badge should move to that line.

### Current selection

37. When the three lines are shown again (with the yellow icon), the line that was selected last should show a "Current selection" badge. Only one line can have the badge, and only on the Port Expenses line of its own port.
38. A line with the badge should not show the "Select" button, unless its figure has changed (see point 40).
39. The badge should be removed when the user changes the Rate by typing, and when the Port Expenses line is deleted.
40. When the figures of the lines have changed after the selection (see the Figures change section), the badge should stay on the same line. The line should also show the text "Figures changed since you selected this. The Rate still shows {rate}." and the "Select" button, so that the user can take the new figure.
41. The selection (the line selected and the amount that was filled) should be saved with the inquiry. When the inquiry is closed and opened again, the badge should still be shown, as long as the Rate was not changed by typing.

### When the figures change

42. The suggestion should be worked out again when the port, the operation, the intended vessel type of the inquiry or the "Port working days" quantity is changed.
43. When the three lines are shown, they should show the new figures as soon as the change is made. When they are hidden, they should show the new figures the next time the user shows them.
44. A change should never change the Rate. The Rate changes only when the user clicks "Select" (see the Selecting an amount section).
45. A change should not show or hide the three lines, except as described in point 22.
46. When there is no suggestion for the new port, operation or vessel type, the icon and the three lines should be removed and the Rate should stay as it is. When a suggestion is available again, the icon is shown again, and the badge, when the selection is still saved.
47. Each port has its own Port Expenses line, its own icon, its own three lines and its own selection. A change at one port should not change another port. The same port in two cards (for example as loading port and as discharge port) is two separate suggestions.
48. When a port is removed, its lines are removed with it. When the Port Expenses line is deleted, its icon and its three lines are removed.

### Port operation (L / D / B)

49. The suggestion should be based on the operation of the port: Loading (L) for a port of loading, Discharge (D) for a port of discharge and Bunkering (B) for a bunkering stop.
50. Only the past calls with the same operation at the same port should be used.
51. A bunkering stop is a port call where "Bunkering" is recorded as the operation in port.
52. No suggestion should be given for canal passages, ballast stops and other port calls.
53. A past loading or discharge call at which bunkering was also done should be counted as a loading or discharge call, not as a bunkering call.

### Vessel type

54. The suggestion should be based on the intended vessel type of the inquiry. The "Intended Vessel" (the vessel name) should not be used.
55. The vessel types UHL 900 ECO MG, UHL 900 ECO MG 4,5m, UHL 900 ECO TTS and UHL 900 ECO TTS 6m should be treated as one group, the UHL F900 Ecolifter. The past calls of all four types should be used together.
56. A vessel type should get its own suggestion only where its own past calls predicted its bills clearly better than the calls of all four types together. The vessel scope in the basis should then show the vessel type, for example "UHL 900 ECO MG vessels". Otherwise it should show "UHL F900 Ecolifter vessels (all types)".
57. For all other vessel types no suggestion should be given and the icon should not be shown.
58. When the inquiry has no intended vessel type, the suggestion of the UHL F900 Ecolifter group should be used.

### Port days

59. The "Port working days" quantity of the Loading Days / Discharge Days section (in the edit overlay the "Loading/Discharging Days" table of the "Port Calls" tab) should be used as the planned port days.
60. For a port where the past calls show that long stays cost clearly more, a planned stay of 8 days or more should be based only on the past calls with a stay of 8 days or more. A planned stay below 8 days should be based only on the past calls with a stay below 8 days, except as described in point 62.
61. For a port where the bill clearly rises with the length of the stay, the amounts should follow the planned port days. The planned days should never be taken beyond the shortest and longest stay of the past calls.
62. When no past call had a stay between the longest normal stay and 8 days, for example 7 days at Rostock for loading, the amounts should be halfway between the normal-stay and the long-stay calls, the confidence should be "Low" and the justification should say so.
63. When the planned port days are outside the port days of the past calls, the warning "Planned stay is outside the stays seen in past calls" should be shown in the heading of the three lines.
64. When no port days are entered, the suggestion without any port days adjustment should be shown.

### Confidence and age of the data

65. The confidence should be "High", "Medium" or "Low" depending on the number of past calls and how close their bills are to each other.
66. A suggestion that is based on only 1 or 2 past calls should always have the confidence "Low" and the text "Treat this as a rough guide" in the justification.
67. A suggestion with the confidence "Low" should show a "Low confidence" tag next to the confidence in the heading.
68. When the last past call is older than 18 months, the justification should say "Based on older data" with the month of the last call.

### Justification (info icon of each line)

69. When the user clicks the info icon of a line, a small box should open next to the icon with the title "How we calculated it" and the justification of that line. The box should close when the user clicks outside it, clicks the icon again or presses Esc. Only one box can be open at a time. The box should stay inside the screen.
70. The justification of each line is created from the fixed text below. The text is fixed.

    **Typical (Median)**

    Normal (3 or more past calls):
    Median (middle value) of {n} past {operation} calls at {port} by {scope}; recent calls count more.

    Added after the first sentence when it applies:
    - Calls with stays under 8 days only: "Based on calls with stays under 8 days."
    - Adjusted for the planned days: "Adjusted for the planned stay of {days} days."

    Planned stay of 8 days or more at a port with a long-stay effect:
    Median (middle value) of the {k} past {operation} calls at {port} with stays of 8 days or more, by {scope}.

    Planned stay with no history (see point 62):
    No past calls at {port} had a stay between {x} and 8 days, so this is halfway between the normal-stay and long-stay calls. Low confidence.

    Only 1 or 2 past calls (see point 66):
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

    Older data (see point 68): Based on older data (last call {month}).
    Last sentence: Rounded to the nearest {rounding}.

71. A word in curly brackets is a placeholder. It should be replaced with the value of the suggestion when the justification is created.
    - {n} the number of past calls used
    - {k} the number of past calls with a stay of 8 days or more
    - {operation} "loading", "discharge" or "bunkering"
    - {port} the name of the port
    - {scope} "UHL F900 Ecolifter vessels (all types)" or the vessel type followed by "vessels", for example "UHL 900 ECO MG vessels"
    - {last} the final bill of the last call, for example $24,600
    - {month} the month and year of the last call, for example Jul 2026
    - {days} the planned port days, for example 3
    - {x} the longest stay in days of the past calls with a stay below 8 days
    - {vessel}, {voyage} and {date} the vessel name, the voyage number and the date of the last call, for example "ADM ATLAS", "ATL 2603" and "13 Jul 2026"
    - {call days} the port days of the last call, for example 5.0, or "port days not recorded"
    - {rounding} "$100", "$50" or "$10" (see point 30)
72. A sentence whose placeholders are all empty should be left out of the justification.

### Data and refresh

73. The suggestions should be based on the final (actual) Port Expenses bills of the past port calls of the UHL vessels. A bill that is blank or 1 or less should not be used. When a call has more than one bill, the bills should be added up.
74. The suggestions should be refreshed from the past port calls on a fixed schedule (to be fixed by the team, for example every night). A suggestion should not change while the overlay is open because of this refresh. Changes caused by the user (see the Figures change section) are not affected.
75. The amounts are in US dollars, like the Income/Expense lines of the inquiry (see Open points).

### History and tracking

76. When the user clicks "Select", the change of the Rate should be recorded in the history of the Inquiry like any other change of the Rate. The three suggestion lines themselves should not be recorded in the history.
77. The system should record when the user shows the three lines with the yellow icon and when "Select" is used. For both the system should record the inquiry, the port, the operation, the vessel type and the planned port days. For "Select" it should also record the line that was used (Typical, High or Last Call), the suggested amount and the Rate that is finally saved on the line. Showing the lines by default (see point 22) should not be recorded as the user opening them.

## Examples

- Rostock, loading, 3 planned days: Typical $24,100, High $25,800, Last Call $24,600. Range $22,700 - $25,800. Confidence High.
- Rostock, loading, 7 planned days: Typical $29,500, High $41,500, Last Call $24,600. Confidence Low (see point 62).
- Rostock, loading, 8 planned days: Typical $34,900, High $41,500, Last Call $24,600. Based on past calls of 8 days or more. Confidence High.
- Rostock, discharge, 2 planned days: Typical $19,000, High $19,600, Last Call $19,000 (the Last Call line is shown even though it is the same as Typical). Confidence High.
- Las Palmas, bunkering: Typical $4,400, High $4,750, Last Call $890. Confidence Medium.
- Port with only 1 past call, for example Able Seaton, loading: Typical $41,200, High $51,100, Last Call $41,200. Confidence Low, "Treat this as a rough guide".
- Aabenraa, loading: no past call, so no icon and no lines.
- Rostock, loading, with a vessel type outside the UHL 900 ECO group (for example Panamax): no icon and no lines. The Rate that was entered earlier stays.
- Selecting (add overlay): Rostock, loading, 3 planned days. The three lines are shown. The user clicks "Select" on "Port Expense - Typical (Median)": the Rate becomes 24,100, the Amount $24,100 and the lines are hidden. The user clicks the yellow icon: the three lines are shown again and Typical has the "Current selection" badge. The user changes the planned days to 12: Typical becomes $34,900 and High $41,500, the badge stays on Typical with the text "Figures changed since you selected this. The Rate still shows $24,100." and the Rate stays 24,100 until the user clicks "Select" on Typical.
- Edit overlay: an Inquiry with a loading port Rostock and a discharge port Rotterdam. In the "Chartering" tab the intended vessel type is UHL 900 ECO MG. In the "Port Calls" tab the Port working days are 3 for Rostock. In the "Accounting" tab the Port Expenses line of Rostock and the Port Expenses line of Rotterdam each have their own icon and their own three lines. When the user clicks "Select" on a line at Rostock, only the Rate of the Rostock Port Expenses line changes.
- Edit overlay, saved Rate: an Inquiry that was saved with a Rate of 24,100 that was selected from Typical. When the Inquiry is opened, the lines are hidden. When the user clicks the yellow icon, Typical shows "Current selection".

## Not in this user story

- Suggestions for "Stevedoring expenses" and "Lashing/welding gang expenses"
- Suggestions for canal passages, ballast stops and other port calls
- Vessel types other than the UHL 900 ECO group
- Cargo type
- Using the "Intended Vessel" (the vessel name) for the suggestion
- Filling the Rate automatically without the user's click
- Port expense lines of the Fixture, the Voyage Estimate and the Voyage (only the Inquiry overlays are covered)
- The "Cargo Income/Expense" table of the add overlay and the Freight Charge line of the edit overlay
- Making "Intended Vessel Type" a mandatory field

## Open points to confirm

1. **Currency.** The past bills are stored without a currency. This story assumes US dollars, like the lines of the inquiry (point 75). Please confirm what should be shown when the Base Currency of the inquiry is not US dollar.
2. **Saved selection.** Point 41 assumes that the selected line is saved with the inquiry so that the badge is shown again later. If the team does not want to store it, the badge is shown only until the overlay is closed.
3. **Lines hidden in the edit overlay.** Point 22 assumes that in the edit overlay the lines are shown by default only when the Port Expenses line has no Rate yet. Otherwise they would be shown on every saved inquiry each time it is opened.
4. **Read-only inquiries.** Point 13 assumes that no icon is shown when the user cannot edit the Rate (no edit right, Trash). Please confirm the other read-only cases.
5. **Bunkering stops.** The add overlay of UAT has no bunkering stop section for a port today. Operation B in this story assumes a bunkering stop can be added to an inquiry. The mockup shows a "Bunkering Stops" section as an assumption. The "Add Bunker Details" button in the Chartering tab of the edit overlay is for fuel details, not for a port stop, so it does not give a bunkering port there either.
6. **Badge after a port change.** Points 37 to 40 keep the "Current selection" badge on the same line when the port is changed, with the text that the figures changed. If the team prefers that a port change removes the selection, point 40 changes for the port only.
