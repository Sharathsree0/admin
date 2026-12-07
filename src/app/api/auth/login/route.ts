import { NextResponse } from 'next/server';
import axios from 'axios';

const BACKEND =
  process.env.BACKEND_URL ||
  (process.env.NODE_ENV === 'production' ? 'https://apx.ptmisbahftc.com' : 'http://localhost:5000');

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Next.js server calls your Express backend (admin credentials only; the storefront has no accounts)
    const expressResponse = await axios.post(`${BACKEND}/api/auth/login`, body);
    const token = expressResponse.data.token;

    if (!token) {
      return NextResponse.json({ message: 'Token missing from backend' }, { status: 401 });
    }

    const response = NextResponse.json({ success: true, message: 'Logged in securely' });

    // Cookie is set on THIS (admin) domain so middleware + the /api proxy can forward it
    response.cookies.set({
      name: 'token',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 2 * 60 * 60, // 2 hours
      path: '/',
    });

    return response;
   } catch (error: any) {
    const target = `${BACKEND}/api/auth/login`;
    console.error('Login proxy failed:', target, error.response?.status, error.message);
    const errorMessage =
      error.response?.data?.message ||
      `Backend call failed: ${error.response?.status ?? error.code} from ${target}`;
    return NextResponse.json({ message: errorMessage }, { status: error.response?.status || 500 });
  }
}
