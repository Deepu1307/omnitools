import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const category = String(body.category || 'General Feedback').slice(0, 80);
    const toolSlug = String(body.toolSlug || 'general').slice(0, 120);
    const name = String(body.name || '').slice(0, 120);
    const replyEmail = String(body.email || '').slice(0, 160);
    const subject = String(body.subject || '').slice(0, 200);
    const message = String(body.message || '').trim().slice(0, 4000);
    const deviceInfo = String(body.deviceInfo || '').slice(0, 300);

    if (!message) {
      return NextResponse.json({ error: 'Please describe your bug, suggestion, or tool request.' }, { status: 400 });
    }

    const dataDir = path.join(process.cwd(), 'data');
    const filePath = path.join(dataDir, 'feedback.json');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    let entries: Array<Record<string, string>> = [];
    if (fs.existsSync(filePath)) {
      try {
        entries = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        if (!Array.isArray(entries)) entries = [];
      } catch {
        entries = [];
      }
    }

    entries.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      targetEmail: 'maadigitalsolutions01@gmail.com',
      category,
      toolSlug,
      name,
      replyEmail,
      subject,
      message,
      deviceInfo,
    });

    fs.writeFileSync(filePath, JSON.stringify(entries, null, 2), 'utf-8');

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Feedback error:', error);
    return NextResponse.json({ error: 'Failed to save feedback.' }, { status: 500 });
  }
}
