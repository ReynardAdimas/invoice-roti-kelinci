import { google } from 'googleapis';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { invoiceMeta, customer, items, subtotal, discount, total } = body;
    const auth = new google.auth.JWT({
      email: process.env.GOOGLE_CLIENT_EMAIL,
      key: (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
      scopes: ['https://www.googleapis.com/auth/spreadsheets']
    });

    const sheets = google.sheets({ version: 'v4', auth });

    const itemDetails = items.map((item: { name: string; qty: number }) => `${item.name}(${item.qty})`).join(', ');

    const rowData = [
      invoiceMeta.id,           
      invoiceMeta.date,         
      customer.name,            
      customer.phone,           
      subtotal,                 
      discount,                 
      total,                    
      itemDetails               
    ];

    await sheets.spreadsheets.values.append({
      spreadsheetId: process.env.GOOGLE_SHEET_ID,
      range: 'Sheet1!A:H', 
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [rowData],
      },
    });

    return NextResponse.json({ success: true, message: 'Data berhasil disimpan' }, { status: 200 });
  } catch (error: any) {
    console.error('Spreadsheet Error detail:', JSON.stringify(error?.response?.data ?? error?.errors ?? error?.message ?? error));
    return NextResponse.json({ success: false, message: 'Gagal menyimpan data' }, { status: 500 });
  }
}