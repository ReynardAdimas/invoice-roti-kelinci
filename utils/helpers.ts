export const generateInvoiceNumber = (): string => {
  const date = new Date();
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const randomId = Math.random().toString(36).substring(2, 5).toUpperCase();
  
  return `INV-${yyyy}${mm}${dd}-${randomId}`;
};

export const formatWhatsAppNumber = (phone: string): string => {
  if (!phone) return "";
  
  let cleaned = phone.replace(/\D/g, '');
  
  if (cleaned.startsWith('0')) {
    return '62' + cleaned.substring(1);
  }
  
  return cleaned;
};