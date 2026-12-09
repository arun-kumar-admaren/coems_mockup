# Settings - Integrations - Email Configuration - ETA Notices

COEMS id:

USER Story:

As a user,
I want to add and manage the e-mail configurations used to send ETA notices in Settings - Integrations
So that ETA notices can be sent from the mailboxes of the company.

acceptance criteria:

1. Option in "Add New"

   * In Settings - Integrations, when the user clicks "Add New", the "Available Integrations" window should show a new option "Email Configuration - ETA Notices" together with the other available integrations.
   * The option should be found by the "Search integrations" field.
   * The option should stay in the list after a configuration is added, so that the user can add another configuration. The user should be able to add more than one e-mail configuration.
   * The option should be available to the same users who can open the other integrations. No new permission is needed.

2. Opening the popup

   * When the user clicks the option, a popup titled "Email Configuration" should open, in the same style as the popups of the other integrations, with an X icon to close it.
   * The popup should open empty, with these default values: Provider "Sedna", and Active on.
   * The popup should scroll when the fields do not fit on the screen.

3. General: Name and Provider

   * The popup should start with the heading "General", with the fields Name and Provider.
   * Name: mandatory text field. It identifies the configuration on the card and wherever the user chooses an e-mail configuration.
   * The name should be unique among the e-mail configurations. If the name already exists, the popup should show "A configuration with this name already exists." and the configuration cannot be saved.
   * Provider: mandatory dropdown inside the popup, below Name. The values should be "Sedna", "Outlook (Microsoft 365)" and "SMTP (username and password)". "Sedna" should be selected by default.
   * The Provider can be chosen only when a new configuration is added. After the configuration is saved, the Provider cannot be changed. In the popup of an existing configuration, the Provider should be shown as disabled, with the saved value. To use another Provider, the user should add a new configuration.
   * The fields below "General" depend on the Provider. When the user selects a Provider, the popup should show only the fields of that Provider, as described in points 4, 5 and 6.

4. Provider "Sedna"

   * Heading "Sedna connection":
     * Tenant: mandatory. The hint below the field should be "The part before .sednanetwork.com".
     * API username: mandatory.
     * API password: mandatory. It should be shown as dots, with an eye icon to show what the user is typing.
     * A "Test connection" button, as described in point 7.
   * Heading "Sender":
     * From user: mandatory. The hint below the field should be "E-mail address or id of the Sedna user". It is the Sedna user the notices are sent from.
     * From team: optional. The hint below the field should be "Leave empty to use the user's default team".
     * Append signature: an on or off setting, on by default. When it is on, the signature of the Sedna user should be added at the end of the ETA notice e-mail.

5. Provider "Outlook (Microsoft 365)"

   * Heading "Microsoft 365 connection":
     * Directory (Tenant) ID: mandatory. The hint below the field should be "Microsoft Entra ID > App registrations > your app > Overview".
     * Application (Client) ID: mandatory.
     * Client Secret: mandatory. It should be shown as dots, with an eye icon to show what the user is typing. The hint below the field should be "Use the secret's Value, not its Secret ID".
     * A "Test connection" button, as described in point 7.
   * Heading "Sender":
     * Sender Email: mandatory, a valid e-mail address. The hint below the field should be "The Microsoft 365 mailbox the e-mails are sent from".
     * Save to Sent Items: an on or off setting, on by default. The text below it should be "Keep a copy in the sender's Sent Items". When it is on, a copy of every ETA notice should be saved in the Sent Items of the sender mailbox.

6. Provider "SMTP (username and password)"

   * Heading "SMTP connection":
     * SMTP Server: mandatory. The hint below the field should be "Host name only, e.g. smtp.office365.com (no https://, no port)".
     * Port: mandatory, a whole number. It should be 587 by default.
     * Encryption: mandatory dropdown with the values "STARTTLS", "SSL/TLS" and "None". "STARTTLS" should be selected by default.
     * Username: mandatory.
     * Password: mandatory. It should be shown as dots, with an eye icon to show what the user is typing.
     * A "Test connection" button, as described in point 7.
   * Heading "Sender":
     * From Email: mandatory, a valid e-mail address.
     * From Name: optional. The hint below the field should be "Optional display name". It is the name that the recipient sees as the sender.

7. Test connection

   * Every Provider should have a "Test connection" button below its connection fields.
   * The test should use the values in the popup, also when they are not saved yet. For an existing configuration, if the API password, the Client Secret or the Password is left empty, the saved value should be used.
   * The test should not send an e-mail.
   * Below the button, the popup should show the last test of the configuration: "Last tested: " with the date and time and the result, "Successful" or "Failed" with the error. If the configuration was never tested, it should show "Not tested yet".
   * For "Outlook (Microsoft 365)", the popup should also show the text "The test checks the sign-in and the Mail.Send permission. The sender mailbox is checked on the first e-mail sent."
   * For "SMTP (username and password)", the popup should also show the text "The test logs in to the server; nothing is sent."
   * While the test runs, the button should be disabled and show "Testing...". After the test, the popup should show "Connection successful" in green, or "Connection failed" in red with the error of the server.
   * The last test should be saved with the configuration when the user clicks Save.
   * The user should be able to save the configuration without a test, and also after a failed test.

8. Secrets

   * The API password, the Client Secret and the SMTP Password should be stored encrypted.
   * After the configuration is saved, the secret should never be shown again. When the user opens an existing configuration, the field should show dots. If the user leaves it empty, the saved value should be kept. If the user types a new value, it should replace the saved value. The eye icon should show only what the user is typing, not the saved value.
   * The system should never send a secret back to the screen, and should not write it in logs.

9. Active

   * Every Provider should have the heading "Active", with an "Active" setting, on or off. It should be on by default.
   * An active configuration can be used to send ETA notices. An inactive configuration should stay saved but should not be used.

10. Save, Cancel and Remove

   * The footer of the popup should have "Cancel" and "Save". An existing configuration should also have "Remove" on the left, in red. A new configuration should not have "Remove".
   * The Save button should be disabled until the user changes a field, and while a mandatory field is empty or not valid. Each field that is not valid should show a message below it.
   * When the user clicks Save, the configuration should be saved, the popup should close, and the configuration should be shown as a card in Integrations.
   * Cancel should close the popup without saving.
   * When the user clicks Remove, the popup should ask for confirmation. After the user confirms, the configuration should be deleted and its card should disappear from Integrations.

11. Card in Integrations

   * Each configuration should be shown as a card in Integrations, like the other integrations, with the name of the configuration, a gear icon and the status.
   * The status should be "Active" with a green dot when the Active setting is on, and "Inactive" with a grey dot when it is off.
   * When the user clicks the gear icon, the popup should open with the saved values.
   * Several configurations should be shown as several cards.

12. Not part of this story

   * Choosing the default e-mail configuration for ETA notices, which configuration an ETA notice is sent from, and what happens when the default configuration is removed or inactive, are covered in a separate user story.
   * The configurations do not have CC or BCC fields.
