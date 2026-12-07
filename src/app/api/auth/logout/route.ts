import { NextResponse } from 'next/server';
import axios from 'axios';

const BACKEND =
  process.env.BACKEND_URL ||
  (process.env.NODE_ENV === 'production' ? 'https://apx.ptmisbahftc.com' : 'http://localhost:5000');

export async function POST() {
  // Best effort: tell the backend, but always clear our own cookie
  await axios.post(`${BACKEND}/api/auth/logout`).catch(() => {});

  const response = NextResponse.json({ success: true, message: 'Logged out successfully' });
  response.cookies.set({
    name: 'token',
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
  });
  return response;
}
