"use client";
import GlassCard from "@/components/GlassCard";

export default function Explore() {
  const cards = [
    { title: "King's Salon", desc: "Premium fades & styles", img: "/images/" },
    { title: "Spark Repairs", desc: "Fast electrical services", img: "/images/fintech-2.jpg" },
    { title: "HomeClean Co.", desc: "Trusted cleaning teams", img: "/images/fintech-3.jpg" },
  ];
  return (
    <section id="explore" className="section bg-gray-50">
      <div className="max-w-6xl mx-auto px-6">
        <h2 className="text-2xl font-semibold mb-6 lowercase">explore trusted <span className="text-accent">services</span></h2>

        <div className="flex gap-4 mb-8">
          <input aria-label="search" type="search" placeholder="Search services or locations..." className="flex-1 rounded-full border border-gray-200 px-4 py-3 outline-none" />
          <button className="btn-accent">search</button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {cards.map((c, i) => <GlassCard key={i} title={c.title} desc={c.desc} img={c.img} />)}
        </div>
      </div>
    </section>
  );
}
