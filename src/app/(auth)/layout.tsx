export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center bg-[#fffbf7] px-4 py-12">
      <div className="mb-8 flex items-center gap-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-600">
          <span className="text-lg font-bold text-white">₹</span>
        </div>
        <span className="text-2xl font-bold text-gray-900">paiso</span>
      </div>
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm ring-1 ring-gray-100">
        {children}
      </div>
    </div>
  )
}
