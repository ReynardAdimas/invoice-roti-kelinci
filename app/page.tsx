'use client';

import { useState, useEffect } from 'react';
import { generateInvoiceNumber, formatWhatsAppNumber } from '../utils/helpers';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
interface Customer {
  name: string;
  phone: string;
  email: string;
}

interface InvoiceMeta {
  id: string;
  date: string;
}

interface Item {
  id: number;
  name: string;
  qty: number;
  price: number;
}

export default function Home() {
  const [customer, setCustomer] = useState<Customer>({ name: '', phone: '', email: '' });
  const [invoiceMeta, setInvoiceMeta] = useState<InvoiceMeta>({ id: '', date: new Date().toISOString().split('T')[0] });
  const [items, setItems] = useState<Item[]>([{ id: Date.now(), name: '', qty: 1, price: 0 }]);
  const [discount, setDiscount] = useState<number>(0);
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  useEffect(() => {
    const draft = localStorage.getItem('invoiceDraft');
    if (draft) {
      const parsed = JSON.parse(draft);
      setCustomer(parsed.customer);
      setItems(parsed.items);
      setDiscount(parsed.discount);
      setInvoiceMeta({
        id: parsed.invoiceMeta?.id || generateInvoiceNumber(), 
        date: new Date().toISOString().split('T')[0]
      });
    } else {
      setInvoiceMeta(prev => ({ ...prev, id: generateInvoiceNumber() }));
    }
  }, []);

  useEffect(() => {
    if (invoiceMeta.id) {
      localStorage.setItem('invoiceDraft', JSON.stringify({ customer, items, discount, invoiceMeta }));
    }
  }, [customer, items, discount, invoiceMeta]);

  const subtotal = items.reduce((acc, item) => acc + (item.qty * item.price), 0);
  const total = subtotal - discount;

  const handleItemChange = (id: number, field: keyof Item, value: string | number) => {
    setItems(items.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const addItem = () => setItems([...items, { id: Date.now(), name: '', qty: 1, price: 0 }]);
  const removeItem = (id: number) => setItems(items.filter(item => item.id !== id));

  const handleSaveAndGenerate = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoiceMeta, customer, items, subtotal, discount, total })
      });
      
      if (res.ok) {
        setIsSaved(true);
        localStorage.removeItem('invoiceDraft');
        alert('Data tersimpan ke Spreadsheet!');
      } else {
        alert('Gagal menyimpan ke Spreadsheet. Data masih aman di draft.');
      }
    } catch (error) {
      alert('Terjadi kesalahan jaringan.');
    }
    setIsLoading(false);
  };

  const downloadPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text('ROTI KELINCI', 14, 22);
    doc.setFontSize(12);
    doc.text(`Invoice: ${invoiceMeta.id}`, 14, 32);
    doc.text(`Tanggal: ${invoiceMeta.date}`, 14, 38);
    doc.text(`Customer: ${customer.name}`, 14, 44);

    const tableData = items.map(item => [
      item.name, 
      item.qty.toString(), 
      `Rp ${item.price.toLocaleString()}`, 
      `Rp ${(item.qty * item.price).toLocaleString()}`
    ]);
    
    autoTable(doc, {
      startY: 50,
      head: [['Barang', 'Jumlah', 'Harga', 'Total']],
      body: tableData,
    });

    const finalY = (doc as any).lastAutoTable?.finalY || 50;

    doc.text(`Subtotal: Rp ${subtotal.toLocaleString()}`, 14, finalY + 10);
    doc.text(`Diskon: Rp ${discount.toLocaleString()}`, 14, finalY + 16);
    doc.text(`Total Akhir: Rp ${total.toLocaleString()}`, 14, finalY + 22); 

    doc.setFontSize(10); 
    doc.setTextColor(100);
    doc.text('Informasi Pembayaran:',14,finalY+32); 
    doc.text('- BCA: 5845055162 a.n. Tri Wuryanto', 14, finalY + 38);
    doc.text('- Mandiri: 1360018485596 a.n. Tri Wuryanto', 14, finalY + 44);
    doc.text('- BNI: 0037108912 a.n. Tri Wuryanto', 14, finalY + 50);
    doc.text('- CIMB Niaga: 760175403300 a.n. Tri Wuryanto', 14, finalY + 56);

    doc.setFontSize(12); 
    doc.setTextColor(0);
    doc.text('Terima kasih telah berbelanja!', 14, finalY + 68); 

    doc.save(`invoice-${invoiceMeta.id}.pdf`); 
  };
  
  // const sendWhatsApp = () => {
  //   const waNumber = formatWhatsAppNumber(customer.phone);
    
  //   // Menyusun daftar barang menjadi teks string
  //   let itemListString = '';
  //   items.forEach((item, index) => {
  //     const itemTotal = item.qty * item.price;
  //     // Format: 1. Nama Roti
  //     //            2 x Rp 10.000 = Rp 20.000
  //     itemListString += `${index + 1}. ${item.name}\n    ${item.qty} x Rp ${item.price.toLocaleString()} = Rp ${itemTotal.toLocaleString()}\n`;
  //   });

  //   // Menyusun kerangka pesan utuh
  //   const message = `Halo *${customer.name}*,

  //   Berikut adalah rincian invoice pembelian Anda di *Toko Roti Kelinci*:

  //   *No. Invoice:* ${invoiceMeta.id}
  //   *Tanggal:* ${invoiceMeta.date}

  //   *Detail Pesanan:*
  //   ${itemListString}
  //   -----------------------------------
  //   *Subtotal:* Rp ${subtotal.toLocaleString()}
  //   *Diskon:* Rp ${discount.toLocaleString()}
  //   *Total Pembayaran: Rp ${total.toLocaleString()}*
  //   -----------------------------------

  //   *Informasi Pembayaran:*
  //   - BCA: 1234 5678 90 a.n. Toko Roti Kelinci
  //   - Mandiri: 0987 6543 21 a.n. Toko Roti Kelinci

  //   Terima kasih telah berbelanja!`;

  //   window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`, '_blank');
  // };

  const sendWhatsApp = () => {
    const waNumber = formatWhatsAppNumber(customer.phone);
    const message = `Halo ${customer.name},\nBerikut invoice pembelian Anda di Roti Kelinci.\nTotal pembayaran: Rp ${total.toLocaleString()}.\nTerima kasih telah berbelanja.`; 
    window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-8">
      <div className="max-w-3xl mx-auto bg-white p-6 rounded-xl shadow-lg">
        <h1 className="text-2xl font-bold mb-6 text-gray-800 border-b pb-4">Web Invoice - Toko Roti Kelinci</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <input type="text" placeholder="Nama Customer (Wajib)" className="border p-2 rounded" value={customer.name} onChange={(e) => setCustomer({...customer, name: e.target.value})} />
          <input type="text" placeholder="Nomor WhatsApp (Wajib)" className="border p-2 rounded" value={customer.phone} onChange={(e) => setCustomer({...customer, phone: e.target.value})} />
        </div>

        <div className="mb-6">
          <h2 className="font-semibold mb-2">Data Barang</h2>
          {items.map((item) => (
            <div key={item.id} className="flex flex-wrap gap-2 mb-2 items-center">
              <input type="text" placeholder="Nama Roti" className="border p-2 rounded flex-1" value={item.name} onChange={(e) => handleItemChange(item.id, 'name', e.target.value)} />
              <input type="number" placeholder="Qty" className="border p-2 rounded w-20" value={item.qty || ''} onChange={(e) => handleItemChange(item.id, 'qty', Number(e.target.value))} />
              <input type="number" placeholder="Harga" className="border p-2 rounded w-32" value={item.price || ''} onChange={(e) => handleItemChange(item.id, 'price', Number(e.target.value))} />
              <div className="w-32 font-medium text-right">Rp {(item.qty * item.price).toLocaleString()}</div>
              {items.length > 1 && <button onClick={() => removeItem(item.id)} className="text-red-500 hover:text-red-700 px-2">X</button>}
            </div>
          ))}
          <button onClick={addItem} className="text-blue-500 text-sm mt-2">+ Tambah Barang</button>
        </div>

        <div className="border-t pt-4 mb-6">
          <div className="flex justify-end items-center gap-4 mb-2">
            <span className="text-gray-600">Subtotal:</span>
            <span className="font-medium w-32 text-right">Rp {subtotal.toLocaleString()}</span>
          </div>
          <div className="flex justify-end items-center gap-4 mb-2">
            <span className="text-gray-600">Diskon:</span>
            <input type="number" className="border p-1 rounded w-32 text-right" value={discount || ''} onChange={(e) => setDiscount(Number(e.target.value))} />
          </div>
          <div className="flex justify-end items-center gap-4 text-xl font-bold mt-4">
            <span>Total Akhir:</span>
            <span className="w-32 text-right">Rp {total.toLocaleString()}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 border-t pt-6">
          {!isSaved ? (
            <button onClick={handleSaveAndGenerate} disabled={isLoading} className="bg-green-600 text-white px-6 py-2 rounded shadow hover:bg-green-700 disabled:opacity-50">
              {isLoading ? 'Menyimpan...' : 'Simpan & Generate Invoice'}
            </button>
          ) : (
            <>
              <button onClick={downloadPDF} className="bg-blue-600 text-white px-6 py-2 rounded shadow hover:bg-blue-700">Download PDF</button>
              <button onClick={sendWhatsApp} className="bg-green-500 text-white px-6 py-2 rounded shadow hover:bg-green-600">Kirim via WhatsApp</button>
              <button onClick={() => window.location.reload()} className="bg-gray-200 text-gray-800 px-6 py-2 rounded shadow hover:bg-gray-300">Buat Baru</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}