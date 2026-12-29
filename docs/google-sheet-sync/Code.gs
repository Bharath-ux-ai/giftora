/**
 * Wrapbloom — Google Sheets Live Backup Sync (Apps Script)
 *
 * Setup (2 minutes):
 * 1. Open Google Sheets (sheets.google.com) and create a sheet named "Wrapbloom Store Records".
 * 2. Click Extensions -> Apps Script, delete any starter code, and paste this entire file.
 * 3. Replace SECRET_TOKEN below with a random strong password of your choice.
 * 4. Click Deploy -> New deployment -> Type: Web app.
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the Web app URL (ends with /exec).
 * 6. In Supabase -> Edge Functions -> Secrets, add:
 *    - GOOGLE_SHEET_WEBHOOK_URL = <your /exec URL>
 *    - GOOGLE_SHEET_SECRET      = <same SECRET_TOKEN>
 */

const SECRET_TOKEN = 'Bharath@2006';

function getOrCreateSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function istTime(iso) {
  const date = iso ? new Date(iso) : new Date();
  return Utilities.formatDate(date, 'Asia/Kolkata', 'dd-MMM-yyyy hh:mm a');
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(5000);
    const payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (SECRET_TOKEN && payload.secret !== SECRET_TOKEN) {
      return ContentService.createTextOutput(JSON.stringify({ error: 'Unauthorized' })).setMimeType(ContentService.MimeType.JSON);
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const type = payload.type || 'order';

    if (type === 'order') {
      const sheet = getOrCreateSheet(ss, 'Orders', [
        'Date (IST)', 'Order No', 'Customer Name', 'Mobile', 'Email',
        'Address', 'City', 'State', 'PIN', 'Items & Personalization',
        'Gift Note', 'Instructions', 'Total (INR)', 'Payment', 'Status'
      ]);
      const itemsText = (payload.items || [])
        .map((i) => {
          const v = i.variantName && i.variantName !== 'Standard' ? ' (' + i.variantName + ')' : '';
          const p = i.personalization ? ' [' + i.personalization + ']' : '';
          return i.quantity + 'x ' + i.productName + v + p;
        })
        .join(', ');
      sheet.appendRow([
        istTime(payload.createdAt),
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
        payload.paymentLabel || 'COD (Unpaid)',
        payload.status || 'pending'
      ]);
    } else if (type === 'contact') {
      const sheet = getOrCreateSheet(ss, 'Enquiries', ['Date (IST)', 'Name', 'Email', 'Message']);
      sheet.appendRow([istTime(payload.createdAt), payload.name || '', payload.email || '', payload.message || '']);
    } else if (type === 'newsletter') {
      const sheet = getOrCreateSheet(ss, 'Newsletter', ['Date (IST)', 'Email']);
      sheet.appendRow([istTime(payload.createdAt), payload.email || '']);
    }

    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ error: String(err) })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
