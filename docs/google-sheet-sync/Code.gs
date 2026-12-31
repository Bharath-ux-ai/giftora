/**
 * Wrapbloom — Google Sheets Live Backup Sync (Apps Script)
 *
 * Setup (2 minutes):
 * 1. Open Google Sheets (sheets.google.com) and create a sheet named "Wrapbloom Store Records".
 * 2. Click Extensions -> Apps Script, delete any starter code, and paste this entire file.
 *    (If you created a standalone script at script.google.com instead, also paste your Sheet ID below.)
 * 3. Replace SECRET_TOKEN below with a random strong password of your choice.
 * 4. Optional check: select "testSetup" in the top toolbar dropdown and click Run to authorize & create tabs.
 * 5. Click Deploy -> New deployment (or Manage deployments -> Edit -> New version) -> Type: Web app.
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 6. Copy the Web app URL (ends with /exec).
 * 7. In Supabase -> Edge Functions -> Secrets, add:
 *    - GOOGLE_SHEET_WEBHOOK_URL = <your /exec URL>
 *    - GOOGLE_SHEET_SECRET      = <same SECRET_TOKEN>
 */

const SECRET_TOKEN = 'Bharath@2006';
const SPREADSHEET_ID = '';

const HEADERS = {
  Orders: [
    'Date (IST)', 'Order No', 'Customer Name', 'Mobile', 'Email',
    'Address', 'City', 'State', 'PIN', 'Items & Personalization',
    'Gift Note', 'Instructions', 'Total (INR)', 'Payment', 'Status'
  ],
  Enquiries: ['Date (IST)', 'Name', 'Email', 'Message'],
  Newsletter: ['Date (IST)', 'Email']
};

function getSpreadsheet_() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;
  if (SPREADSHEET_ID && SPREADSHEET_ID.trim()) {
    return SpreadsheetApp.openById(SPREADSHEET_ID.trim());
  }
  throw new Error('No Google Sheet attached. Open Apps Script via Extensions -> Apps Script inside your sheet, or paste the Sheet ID into SPREADSHEET_ID.');
}

function getOrCreateSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function istTime_(iso) {
  const date = iso ? new Date(iso) : new Date();
  return Utilities.formatDate(date, 'Asia/Kolkata', 'dd-MMM-yyyy hh:mm a');
}

function buildOrderRow_(payload) {
  const itemsText = (payload.items || [])
    .map((i) => {
      const v = i.variantName && i.variantName !== 'Standard' ? ' (' + i.variantName + ')' : '';
      const p = i.personalization ? ' [' + i.personalization + ']' : '';
      return i.quantity + 'x ' + i.productName + v + p;
    })
    .join(', ');
  return [
    istTime_(payload.createdAt),
    payload.orderNumber || '',
    payload.customerName || '',
    payload.customerPhone || '',
    payload.customerEmail || '',
    payload.addressLine || '',
    payload.city || '',
    payload.state || '',
    payload.pinCode || '',
    itemsText,
    payload.giftNote || '',
    payload.instructions || '',
    payload.totalRupees || 0,
    payload.paymentLabel || 'Cash on Delivery (Unpaid)',
    payload.status || 'pending'
  ];
}

/** Select "testSetup" in the Apps Script toolbar and click Run once to grant access & create tabs. */
function testSetup() {
  const ss = getSpreadsheet_();
  getOrCreateSheet_(ss, 'Orders', HEADERS.Orders);
  getOrCreateSheet_(ss, 'Enquiries', HEADERS.Enquiries);
  getOrCreateSheet_(ss, 'Newsletter', HEADERS.Newsletter);
  Logger.log('Wrapbloom tabs verified in: ' + ss.getName());
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, service: 'Wrapbloom Google Sheet Sync' }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  if (!e || !e.postData) {
    return ContentService
      .createTextOutput(JSON.stringify({ error: 'doPost expects an HTTP POST request from Supabase, not the manual Run button. Run testSetup instead.' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(5000);
    const payload = JSON.parse(e.postData.contents || '{}');
    if (SECRET_TOKEN && payload.secret !== SECRET_TOKEN) {
      return ContentService.createTextOutput(JSON.stringify({ error: 'Unauthorized' })).setMimeType(ContentService.MimeType.JSON);
    }

    const ss = getSpreadsheet_();
    const type = payload.type || 'order';

    if (type === 'order') {
      const sheet = getOrCreateSheet_(ss, 'Orders', HEADERS.Orders);
      sheet.appendRow(buildOrderRow_(payload));
    } else if (type === 'order_update') {
      const sheet = getOrCreateSheet_(ss, 'Orders', HEADERS.Orders);
      const orderNo = String(payload.orderNumber || '').trim();
      const values = sheet.getDataRange().getValues();
      let foundRow = -1;
      for (let r = values.length - 1; r >= 1; r--) {
        if (String(values[r][1]).trim() === orderNo) {
          foundRow = r + 1;
          break;
        }
      }
      if (foundRow > 0) {
        if (payload.paymentLabel) sheet.getRange(foundRow, 14).setValue(payload.paymentLabel);
        if (payload.status) sheet.getRange(foundRow, 15).setValue(payload.status);
      } else if (orderNo) {
        sheet.appendRow(buildOrderRow_(payload));
      }
    } else if (type === 'contact') {
      const sheet = getOrCreateSheet_(ss, 'Enquiries', HEADERS.Enquiries);
      sheet.appendRow([istTime_(payload.createdAt), payload.name || '', payload.email || '', payload.message || '']);
    } else if (type === 'newsletter') {
      const sheet = getOrCreateSheet_(ss, 'Newsletter', HEADERS.Newsletter);
      sheet.appendRow([istTime_(payload.createdAt), payload.email || '']);
    }

    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ error: String(err) })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
