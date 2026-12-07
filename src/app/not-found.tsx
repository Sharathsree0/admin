// app/not-found.tsx
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center h-screen">
      <h2 className="text-4xl font-bold">404</h2>
      <p className="mt-2 text-gray-600">This page could not be found.</p>
      <Link href="/" className="mt-4 text-blue-600 hover:underline">
        Return Home
      </Link>
    </div>
  );
}