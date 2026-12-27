import { NextResponse } from 'next/server';
import { getServiceClient, TABLES } from '@/lib/supabase';

export async function POST(request: Request) {
  try {
    const { nome, email, messaggio } = await request.json();

    if (!messaggio || !String(messaggio).trim()) {
      return NextResponse.json(
        { message: 'Scrivi un feedback prima di inviare.' },
        { status: 400 }
      );
    }

    const nomePulito = nome ? String(nome).trim() : '';
    const emailPulita = email ? String(email).trim().toLowerCase() : '';

    if (emailPulita) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(emailPulita)) {
        return NextResponse.json(
          { message: 'Email non valida.' },
          { status: 400 }
        );
      }
    }

    const client = getServiceClient();
    const { error } = await client
      .from(TABLES.MESSAGES)
      .insert({
        nome: nomePulito || 'Anonimo',
        email: emailPulita,
        messaggio: String(messaggio).trim(),
        created_at: new Date().toISOString(),
      });
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Support error:', error);
    return NextResponse.json(
      { message: 'Errore del server.' },
      { status: 500 }
    );
  }
}
