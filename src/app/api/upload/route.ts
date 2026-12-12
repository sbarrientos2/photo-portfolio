import { NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import { auth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const FOLDER = 'portfolio';

/** Signs a client-side upload to Cloudinary. Admin only. */
export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    // Lets the client fall back to the unsigned upload preset.
    return NextResponse.json({ signed: false });
  }

  const timestamp = Math.round(Date.now() / 1000);
  const signature = cloudinary.utils.api_sign_request({ timestamp, folder: FOLDER }, CLOUDINARY_API_SECRET);

  return NextResponse.json({
    signed: true,
    signature,
    timestamp,
    folder: FOLDER,
    cloudName: CLOUDINARY_CLOUD_NAME,
    apiKey: CLOUDINARY_API_KEY,
  });
}
