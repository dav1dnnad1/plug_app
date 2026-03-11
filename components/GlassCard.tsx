import Image from "next/image";

export default function GlassCard({ title, desc, img }: { title: string; desc: string; img: string }) {
  return (
    <div className="glass-card p-6 flex flex-col items-start gap-4">
      <div className="w-full h-44 relative rounded-lg overflow-hidden">
        <Image src={img} alt={title} fill className="object-cover" />
      </div>
      <div>
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="text-sm text-gray-600 mt-1">{desc}</p>
      </div>
    </div>
  );
}
