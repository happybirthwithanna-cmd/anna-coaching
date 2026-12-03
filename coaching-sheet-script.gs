// Anna Pifko Coaching: receives the booking and feedback forms from the coaching website.
//   "Bookings" tab – one row per session request, newest at the top
//   "Feedback" tab – one row per piece of feedback, newest at the top
//   "Agreements" tab – one row per signed coaching agreement, newest at the top
//     (the client also gets a short confirmation email from you)
//   "Dashboard" tab – charts and a themes table built from the Feedback tab; it refreshes by itself
//     after every new piece of feedback, or from the menu: Coaching → Refresh dashboard
// You get a short email for each one. The email names the person but holds no answers:
// open the Sheet to read them.

const NOTIFY = "work.anna.pifko@gmail.com";   // who gets the "new form" email
const OLIVE_TINT = "#F2F3EA";
const ORDERS = {
  Bookings: ["Received", "Name", "Email", "Session", "Language", "Preferred times", "What they want to work on", "Agreed to terms", "Site language"],
  Feedback: ["Received", "Name", "Rating", "Sessions", "Goal before (0-10)", "Goal now (0-10)", "Helped with", "Would recommend",
    "What changed", "What could be better", "Permission to share", "Site language"],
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
              "Программа: " + (data.Programme || "") + "\nДата начала: " + (data["Start date"] || "") + "\nСтоимость: " + (data.Fee || "") + "\n" +
              "Подписано: " + (data.Signature || "") + ", " + (data["Date signed"] || "") +
              "\n\nПолный текст договора: https://annapifko.co.uk/#agreement\n\nДо встречи,\nАнна Пифко"
            : "Dear " + who + ",\n\nThank you for signing the coaching agreement (Version 1, December 2026).\n\n" +
              "Programme: " + (data.Programme || "") + "\nStart date: " + (data["Start date"] || "") + "\nFee: " + (data.Fee || "") + "\n" +
              "Signed: " + (data.Signature || "") + ", " + (data["Date signed"] || "") +
              "\n\nThe full agreement is at https://annapifko.co.uk/#agreement\n\nI look forward to working with you,\nAnna Pifko",
          { name: "Anna Pifko", replyTo: NOTIFY });
      }
    } else {
      try { updateDashboard(); } catch (err) { console.error(err); }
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
  updateDashboard();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const blank = ss.getSheetByName("Sheet1");
  if (blank && !blank.getLastRow() && ss.getSheets().length > 1) ss.deleteSheet(blank);
}


// ---------- Dashboard ----------
// Themes: each one counts a response if the client ticked it, or if their comments contain one of its words.
const THEMES = [
  ["Clarity about my goals", ["clarity", "clear", "goal", "direction", "what i want", "ясност", "цел", "направлен"]],
  ["Burnout and stress", ["burnout", "burnt out", "burned out", "stress", "exhaust", "overwhelm", "выгора", "стресс", "устал"]],
  ["Looking after myself", ["look after myself", "self-care", "take care of myself", "prioriti", "put myself first", "rest", "забот", "себя на первое"]],
  ["Confidence and self-worth", ["confiden", "self-worth", "believe in myself", "self-esteem", "уверен", "самооцен", "ценност"]],
  ["Making a decision", ["decision", "decide", "choice", "choose", "решени", "выбор"]],
  ["Work and career", ["job", "work", "career", "role", "работ", "карьер"]],
  ["Relationships", ["relationship", "partner", "husband", "wife", "family", "отношени", "партнёр", "муж", "семь"]],
  ["Parenting", ["parent", "child", "children", "kids", "mum", "mother", "родител", "ребён", "дет"]],
  ["A life change", ["change", "transition", "move", "new chapter", "перемен", "переезд", "измени"]],
  ["Feeling heard", ["listened", "heard", "safe", "not judged", "understood", "услыш", "слуша", "понял", "безопас"]]
];

function onOpen() {
  SpreadsheetApp.getUi().createMenu("Coaching").addItem("Refresh dashboard", "updateDashboard").addToUi();
}

function num(v) { const n = Number(v); return v === "" || v === "-" || isNaN(n) ? null : n; }
function avg(a) { return a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : ""; }

function updateDashboard() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const fb = sheet("Feedback");
  const vals = fb.getDataRange().getValues();
  const head = vals.shift() || [];
  const col = k => head.indexOf(k);
  const rows = vals.filter(r => r.join("") !== "" && String(r[col("Name")]).toUpperCase().indexOf("TEST") !== 0);

  let d = ss.getSheetByName("Dashboard");
  if (!d) d = ss.insertSheet("Dashboard", 0);
  d.getCharts().forEach(c => d.removeChart(c));
  d.clear(); d.setHiddenGridlines(true);
  d.setColumnWidth(1, 230); d.setColumnWidths(2, 3, 110); d.setColumnWidth(5, 30); d.setColumnWidth(6, 420);

  d.getRange("A1").setValue("Coaching feedback dashboard").setFontSize(18).setFontWeight("bold").setFontColor("#3f4a20");
  d.getRange("A2").setValue("Updated " + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "d MMM yyyy, HH:mm") +
    " · " + rows.length + " responses (rows whose name starts with TEST are left out)").setFontColor("#5d6150");
  if (!rows.length) { d.getRange("A4").setValue("No feedback yet. The dashboard fills in by itself when the first response arrives."); return; }

  const rating = rows.map(r => num(r[col("Rating")])).filter(n => n !== null);
  const pairs = rows.map(r => [num(r[col("Goal before (0-10)")]), num(r[col("Goal now (0-10)")])]).filter(p => p[0] !== null && p[1] !== null);
  const rec = rows.map(r => String(r[col("Would recommend")] || "")).filter(String);
  const yes = rec.filter(x => x === "Yes").length;

  // key figures
  const kf = [["Key figures", ""],
    ["Responses", rows.length],
    ["Average rating (out of 5)", avg(rating)],
    ["Average closeness to goal before (0-10)", avg(pairs.map(p => p[0]))],
    ["Average closeness to goal now (0-10)", avg(pairs.map(p => p[1]))],
    ["Average progress (points)", avg(pairs.map(p => p[1] - p[0]))],
    ["Clients who moved closer to their goal", pairs.length ? Math.round(pairs.filter(p => p[1] > p[0]).length / pairs.length * 100) + "%" : ""],
    ["Would recommend (yes)", rec.length ? Math.round(yes / rec.length * 100) + "%" : ""]];
  d.getRange(4, 1, kf.length, 2).setValues(kf);
  styleTable(d, 4, kf.length, 2);

  // rating distribution
  const r0 = 14;
  const dist = [["Rating", "Responses"]].concat([1, 2, 3, 4, 5].map(n => [n + " star" + (n > 1 ? "s" : ""), rating.filter(x => x === n).length]));
  d.getRange(r0, 1, dist.length, 2).setValues(dist); styleTable(d, r0, dist.length, 2);

  // before / now
  const r1 = r0 + dist.length + 2;
  const bn = [["", "Before coaching", "Now"], ["Closeness to goal (average, 0-10)", avg(pairs.map(p => p[0])) || 0, avg(pairs.map(p => p[1])) || 0]];
  d.getRange(r1, 1, 2, 3).setValues(bn); styleTable(d, r1, 2, 3);

  // recommend
  const r2 = r1 + 4;
  const rc = [["Would recommend", "Responses"], ["Yes", yes], ["Maybe", rec.filter(x => x === "Maybe").length], ["No", rec.filter(x => x === "No").length]];
  d.getRange(r2, 1, rc.length, 2).setValues(rc); styleTable(d, r2, rc.length, 2);

  // themes (thematic analysis)
  const r3 = r2 + rc.length + 2;
  const themeRows = THEMES.map(([name, words]) => {
    let n = 0, quote = "";
    rows.forEach(r => {
      const ticked = String(r[col("Helped with")] || "").split(", ").indexOf(name) > -1;
      const text = String(r[col("What changed")] || "");
      const hit = words.some(w => text.toLowerCase().indexOf(w) > -1);
      if (ticked || hit) { n++; if (!quote && text) quote = text.length > 160 ? text.slice(0, 157) + "…" : text; }
    });
    return [name, n, Math.round(n / rows.length * 100) / 100, quote];
  }).filter(t => t[1] > 0).sort((a, b) => b[1] - a[1]);
  d.getRange(r3 - 1, 1).setValue("Themes: what coaching helped with (ticked by the client or found in their comments)").setFontWeight("bold").setFontColor("#3f4a20");
  const th = [["Theme", "Clients", "Share of clients", "Example from comments"]].concat(themeRows.length ? themeRows : [["No themes yet", 0, 0, ""]]);
  d.getRange(r3, 1, th.length, 4).setValues(th); styleTable(d, r3, th.length, 4);
  d.getRange(r3 + 1, 3, th.length - 1, 1).setNumberFormat("0%");
  d.getRange(r3, 4, th.length, 1).setWrap(true);
  d.setColumnWidth(4, 420);

  // improvement ideas
  const r4 = r3 + th.length + 2;
  const ideas = rows.map(r => [Utilities.formatDate(new Date(r[col("Received")]), Session.getScriptTimeZone(), "d MMM yyyy"), String(r[col("What could be better")] || "")]).filter(x => x[1] && x[1] !== "-");
  const ib = [["Ideas for improving", ""]].concat(ideas.length ? ideas : [["", "None yet"]]);
  d.getRange(r4, 1, ib.length, 2).setValues(ib); styleTable(d, r4, ib.length, 2); d.getRange(r4, 2, ib.length, 1).setWrap(true);

  // charts, to the right of the tables
  const olive = "#55612f", terra = "#b5603c", pale = "#c9ccb8";
  d.insertChart(d.newChart().setChartType(Charts.ChartType.COLUMN).addRange(d.getRange(r0, 1, dist.length, 2))
    .setPosition(4, 6, 0, 0).setOption("title", "Ratings").setOption("legend", { position: "none" })
    .setOption("colors", [olive]).setOption("width", 420).setOption("height", 240).build());
  d.insertChart(d.newChart().setChartType(Charts.ChartType.BAR).addRange(d.getRange(r1, 1, 2, 3))
    .setPosition(17, 6, 0, 0).setOption("title", "Closeness to goal: before and now (0-10)").setOption("colors", [pale, olive])
    .setOption("hAxis", { minValue: 0, maxValue: 10 }).setOption("width", 420).setOption("height", 200).build());
  d.insertChart(d.newChart().setChartType(Charts.ChartType.PIE).addRange(d.getRange(r2, 1, rc.length, 2))
    .setPosition(28, 6, 0, 0).setOption("title", "Would recommend").setOption("pieHole", 0.5)
    .setOption("colors", [olive, pale, terra]).setOption("width", 420).setOption("height", 220).build());
  if (themeRows.length) {
    d.insertChart(d.newChart().setChartType(Charts.ChartType.BAR).addRange(d.getRange(r3, 1, th.length, 2))
      .setPosition(40, 6, 0, 0).setOption("title", "Themes (number of clients)").setOption("legend", { position: "none" })
      .setOption("colors", [terra]).setOption("width", 420).setOption("height", Math.max(220, 34 * themeRows.length + 60)).build());
  }
}

function styleTable(sh, row, rows, cols) {
  sh.getRange(row, 1, 1, cols).setFontWeight("bold").setBackground(OLIVE_TINT);
  sh.getRange(row, 1, rows, cols).setBorder(true, true, true, true, true, true, "#dfe1d3", SpreadsheetApp.BorderStyle.SOLID).setVerticalAlignment("top");
}
