# Switching on the coaching forms

When someone presses **Send request** or **Send feedback** on the coaching website, their
answers are saved as a new row in a Google Sheet in **your own Google account**
(work.anna.pifko@gmail.com). You also get a short email for each one. The email holds the
person's name only, not their answers.

Until this is set up, the forms still work: they open the visitor's email app with a
message to you that's ready to send.

You do this once. It takes about ten minutes.

## 1. Make the Sheet

1. Sign in to Google as **work.anna.pifko@gmail.com**.
2. Go to **sheets.new**. A blank spreadsheet opens.
3. Name it **Coaching forms** (top left).

## 2. Add the script

1. In the Sheet: **Extensions → Apps Script**.
2. Delete everything in the editor. Then paste the whole of **coaching-sheet-script.gs**
   (it's in the same folder as this guide).
3. Press the save icon.
4. In the menu at the top, choose **setupSheet** and press **Run**. Google asks for
   permission: choose your account, then **Advanced → Go to (unsafe) → Allow**. This
   warning appears for every home-made script. It's your own code running in your own
   account. The Sheet now has four tabs: **Dashboard**, **Bookings**, **Feedback** and **Agreements**.

## 3. Publish it

1. Top right: **Deploy → New deployment**.
2. Click the cog next to "Select type" and choose **Web app**.
3. Fill in:
   - Description: `Coaching forms`
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Press **Deploy**.
5. Copy the **Web app URL** (it starts `https://script.google.com/macros/s/`) and send it
   to Claude. Claude puts it into the website as `sheetUrl`.

## The Dashboard tab

The **Dashboard** tab rebuilds itself every time new feedback arrives. It shows:
- key figures: number of responses, average rating, how close clients felt to their goal before
  coaching and now, average progress, and the share who would recommend you
- charts: ratings, closeness to goal before and now, would recommend
- **themes**: what coaching helped with. A theme counts when the client ticked it, or when their
  comments use words that belong to it (for example "burnout", "job" or "decision", in English or
  Russian). Each theme shows how many clients mentioned it, and an example from their comments.
- ideas for improving, taken from "What could I do better?"

Feedback from anyone whose name starts with **TEST** is left out, so you can test the form freely.
If you change something by hand, use the **Coaching → Refresh dashboard** menu (it appears at the
top of the Sheet after you reload it).

## 4. Test

Fill in the booking, feedback and agreement forms on the website with made-up details. Within a few seconds a row should
appear in each tab, and you should get an email for each (the agreement also sends a confirmation to the email you typed). Delete the test rows afterwards.

## Keeping it safe

- Don't share the Sheet with anyone. People write personal things in the booking form.
- Turn on 2-Step Verification for work.anna.pifko@gmail.com.
- Delete booking requests that don't turn into clients after a while (12 months is
  what your doula privacy notice uses).
- If you ever change the script, use **Deploy → Manage deployments → Edit → New version**
  so the web address stays the same.
