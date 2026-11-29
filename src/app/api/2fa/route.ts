import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import speakeasy from 'speakeasy';
import { z } from 'zod';

const verifySchema = z.object({
  secret: z.string().min(1),
  token: z.string().length(6),
});

// Generate a TOTP secret + QR code
export async function GET() {
  const secret = speakeasy.generateSecret({ name: 'FindMy' });
  const qr = await QRCode.toDataURL(secret.otpauth_url!);
  return NextResponse.json({ secret: secret.base32, qr });
}

// Verify a TOTP token
export async function POST(req: Request) {
  const parsed = verifySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: z.treeifyError(parsed.error) },
      { status: 400 },
    );
  }
  const verified = speakeasy.totp.verify({
    secret: parsed.data.secret,
    encoding: 'base32',
    token: parsed.data.token,
    window: 1,
  });
  return NextResponse.json({ verified });
}
