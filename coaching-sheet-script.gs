// Anna Pifko Coaching: receives the booking and feedback forms from the coaching website.
//   "Bookings" tab – one row per session request, newest at the top
//   "Feedback" tab – one row per piece of feedback, newest at the top
//   "Agreements" tab – one row per signed coaching agreement, newest at the top
//     (the client also gets a short confirmation email from you)
// You get a short email for each one. The email names the person but holds no answers:
// open the Sheet to read them.

const NOTIFY = "work.anna.pifko@gmail.com";   // who gets the "new form" email
const OLIVE_TINT = "#F2F3EA";
const ORDERS = {
  Bookings: ["Received", "Name", "Email", "Session", "Language", "Preferred times", "What they want to work on", "Agreed to terms", "Site language"],
  Feedback: ["Received", "Name", "Rating", "Sessions", "What changed", "What could be better", "Permission to share", "Site language"],
  Agreements: ["Received", "Name", "Email", "Phone", "Programme", "Start date", "Fee", "Signature", "Date signed", "Agreement version",
    "Agreed: terms", "Agreed: not therapy, treatment disclosed", "Agreed: data use", "Site language"]
};
const WIDE = ["Agreed: not therapy, treatment disclosed", "What they want to work on", "Preferred times", "What changed", "What could be better", "Permission to share"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.website) return ok();                      // a spam robot filled the hidden field
    const tab = data.Form === "Feedback" ? "Feedback" : data.Form === "Agreement" ? "Agreements" : "Bookings";
    delete data.Form; delete data.website;
    data.Received = new Date();
    const sh = sheet(tab);
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    Object.keys(data).forEach(k => { if (head.indexOf(k) === -1) { head.push(k); sh.getRange(1, head.length).setValue(k); } });
    sh.insertRowBefore(2);                               // newest at the top
    sh.getRange(2, 1, 1, head.length).setValues([head.map(k => data[k] === undefined ? "" : data[k])])
      .setWrap(true).setVerticalAlignment("top").setBackground(null).setFontWeight("normal");
    sh.getRange(2, 1).setNumberFormat("d mmm yyyy, hh:mm");

    const who = data.Name || "Someone";
    const url = SpreadsheetApp.getActiveSpreadsheet().getUrl();
    if (tab === "Bookings") {
      MailApp.sendEmail(NOTIFY, "New coaching request: " + who,
        who + " has asked to book a coaching session (" + (data.Session || "") + ").\n\nOpen the Bookings tab to read it and reply:\n" + url);
    } else if (tab === "Agreements") {
      MailApp.sendEmail(NOTIFY, "Coaching agreement signed: " + who,
        who + " has signed the coaching agreement (" + (data.Programme || "") + ", starting " + (data["Start date"] || "?") +
        ").\n\nOpen the Agreements tab to see it:\n" + url);
      if (data.Email && /^\S+@\S+\.\S+$/.test(data.Email)) {
        const ru = data["Site language"] === "ru";
        MailApp.sendEmail(data.Email,
          ru ? "Ваш договор на коучинг с Анной Пифко" : "Your coaching agreement with Anna Pifko",
          ru
            ? "Здравствуйте, " + who + "!\n\nСпасибо, что подписали договор на коучинг (версия 1, декабрь 2026).\n\n" +
              "Программа: " + (data.Programme || "") + "\nДата начала: " + (data["Start date"] || "") + "\nСтоимость: £50 за сессию, если не договорились иначе\n" +
              "Подписано: " + (data.Signature || "") + ", " + (data["Date signed"] || "") +
              "\n\nПолный текст договора: https://annapifko.co.uk/#agreement\n\nДо встречи,\nАнна Пифко"
            : "Dear " + who + ",\n\nThank you for signing the coaching agreement (Version 1, December 2026).\n\n" +
              "Programme: " + (data.Programme || "") + "\nStart date: " + (data["Start date"] || "") + "\nFee: £50 per 60-minute session, unless agreed otherwise\n" +
              "Signed: " + (data.Signature || "") + ", " + (data["Date signed"] || "") +
              "\n\nThe full agreement is at https://annapifko.co.uk/#agreement\n\nI look forward to working with you,\nAnna Pifko",
          { name: "Anna Pifko", replyTo: NOTIFY });
      }
    } else {
      MailApp.sendEmail(NOTIFY, "New coaching feedback" + (data.Rating && data.Rating !== "-" ? " (" + data.Rating + "/5)" : ""),
        who + " has left feedback.\n\nOpen the Feedback tab to read it:\n" + url);
    }
    return ok();
  } finally {
    lock.releaseLock();
  }
}

function ok() { return ContentService.createTextOutput("ok"); }

function sheet(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (!sh.getLastRow()) {
    const h = ORDERS[name];
    sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight("bold").setBackground(OLIVE_TINT).setWrap(true);
    sh.setFrozenRows(1); sh.setFrozenColumns(2);
    h.forEach((k, i) => sh.setColumnWidth(i + 1, k === "Received" ? 140 : WIDE.indexOf(k) > -1 ? 320 : 170));
  }
  return sh;
}

// Run this once from the editor after pasting: it makes both tabs and asks for permission.
function setupSheet() {
  sheet("Bookings"); sheet("Feedback"); sheet("Agreements");
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const blank = ss.getSheetByName("Sheet1");
  if (blank && !blank.getLastRow() && ss.getSheets().length > 1) ss.deleteSheet(blank);
}
