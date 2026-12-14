import Link from "next/link";

export const metadata = {
  title: "Payment",
  robots: { index: false, follow: false },
};

export default function PaymentPage() {
  return (
    <section className="py-20 bg-gray-50 min-h-screen">
      <div className="max-w-lg mx-auto px-4 text-center">
        <div className="bg-white rounded-xl shadow-sm border p-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Pay at the time of service</h1>
          <p className="text-gray-600 mb-6">
            Online payment isn&apos;t available. Your technician will collect payment when your
            grill cleaning is complete.
          </p>
          <Link href="/" className="inline-block text-orange-500 font-semibold hover:text-orange-600 transition-colors">
            &larr; Return to Home
          </Link>
        </div>
      </div>
    </section>
  );
}
