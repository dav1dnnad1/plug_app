export default function GlassContainer({ children }: { children: React.ReactNode }) {
  return (
    <div className="backdrop-blur-md bg-white/10 border border-white/20 rounded-2xl p-6 shadow-lg hover:bg-white/20 transition-all duration-500">
      {children}
    </div>
  );
}
