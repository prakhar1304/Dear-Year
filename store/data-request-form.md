# The data request form (Google Forms)

The privacy policy and the data deletion page link to a Google Form, so people have a way to ask about their data or ask for help deleting it. Build it like this, then put its link in the two pages (see the end).

Dear Year has no server, so the developer never holds anyone's letters. The form is a contact channel: most answers will be "here's how to delete it on your phone". That is fine, and it's what Google asks for: a clear way to reach you about data.

## Create it

1. Go to [forms.google.com](https://forms.google.com) → **Blank form**.
2. **Title:** `Dear Year – data request`
3. **Description:**

   ```
   Dear Year – Time Capsule Diary keeps everything on your phone. We have no account system and no server, so we never receive your letters, photos or voice notes.

   You can delete all your data yourself: open the app → You → Erase everything. Uninstalling the app also deletes everything.

   Use this form if you have a question about your data or need help deleting it. We only use your email to reply, and delete your request once it's resolved.
   ```

4. Settings (gear icon) → **Responses**: turn **Collect email addresses** to *Verified* or *Responder input*. Leave "Limit to 1 response" off, so people don't need to sign in.

## Questions

| # | Question | Type | Required | Options |
|---|---|---|---|---|
| 1 | What can we help with? | Multiple choice | Yes | I want to delete my data · I have a question about privacy · Something else |
| 2 | Tell us more | Paragraph | No | (hint: "Your phone model and what you've tried, if it's about deleting") |
| 3 | I understand Dear Year stores my letters only on my phone, so deleting them happens on my device | Checkbox | Yes | I understand |

Don't ask for anything else: no phone number, no name, nothing from the letters.

## After a request comes in

- Reply within 30 days (aim for a few days).
- For a deletion request, send the steps: **You → Erase everything → Erase all**, or uninstall the app.
- Then delete the response in Forms (**Responses → ⋮ → Delete**), as the privacy policy promises.

## Put the link in

Click **Send → link icon → Shorten URL**. You get something like `https://forms.gle/AbCdEf123`. Replace `https://forms.gle/REPLACE-WITH-YOUR-FORM` in:

- `docs/privacy.html` (one place)
- `docs/delete-data.html` (one place)

```bash
sed -i 's#https://forms.gle/REPLACE-WITH-YOUR-FORM#https://forms.gle/AbCdEf123#' docs/privacy.html docs/delete-data.html
```
