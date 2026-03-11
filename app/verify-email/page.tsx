export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="bg-white p-6 rounded-xl shadow-lg max-w-md text-center">
        <h1 className="text-2xl font-bold mb-3">Verify Your Email</h1>
        <p className="text-gray-600 mb-6">
          We've sent you a confirmation link. Click it, then return here.
        </p>

        <a
          href="/login"
          className="block w-full bg-indigo-600 text-white py-2 rounded hover:bg-indigo-700 transition"
        >
          Continue to Login
        </a>
      </div>
    </div>
  );
}
