const path = require('path');
const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

const BUCKET = 'invoices';
const uploadsDir = path.join(__dirname, '..', 'uploads');

// Supabase Storage is used when configured (production). Without it, files
// fall back to local disk so the app still works for local development
// without a Supabase account.
const supabase =
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
    : null;

function randomName(originalName) {
  const ext = path.extname(originalName);
  return `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
}

async function saveInvoice(file) {
  if (!file) return null;
  const filename = randomName(file.originalname);

  if (supabase) {
    const { error } = await supabase.storage.from(BUCKET).upload(filename, file.buffer, {
      contentType: file.mimetype,
    });
    if (error) throw new Error(`העלאת הקובץ נכשלה: ${error.message}`);
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(filename);
    return data.publicUrl;
  }

  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
  fs.writeFileSync(path.join(uploadsDir, filename), file.buffer);
  return `/uploads/${filename}`;
}

async function deleteInvoice(invoiceImagePath) {
  if (!invoiceImagePath) return;

  if (supabase && invoiceImagePath.includes(`/${BUCKET}/`)) {
    const filename = invoiceImagePath.split(`/${BUCKET}/`).pop();
    if (filename) {
      await supabase.storage.from(BUCKET).remove([filename]).catch(() => {});
    }
    return;
  }

  const filename = path.basename(invoiceImagePath);
  fs.unlink(path.join(uploadsDir, filename), () => {});
}

module.exports = { saveInvoice, deleteInvoice };
