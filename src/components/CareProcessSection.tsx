import Image from "next/image";
import { CheckCircle2 } from "lucide-react";
import { CARE_PROCESS } from "@/data/clinic";

export default function CareProcessSection() {
  return (
    <section id="process" className="bg-slate-900/[0.03] border-y border-slate-900/10 py-12 sm:py-16 lg:flex lg:min-h-[calc(100vh-76px)] lg:flex-col lg:justify-center">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">
            Our Care Process
          </span>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-[#132238] sm:text-4xl">
            How TreevaCare Homeopathy Works
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#132238]/75">
            A calm, structured 3-step journey from your first consultation to lasting relief.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {CARE_PROCESS.map((item) => (
            <div
              key={item.step}
              className="relative rounded-2xl border border-slate-900/10 bg-white p-6 text-center shadow-sm sm:text-left"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#132238] font-serif text-base font-bold text-amber-300">
                {item.step}
              </span>
              <h3 className="mt-4 font-serif text-lg font-semibold text-[#132238]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#132238]/75">
                {item.description}
              </p>
            </div>
          ))}
        </div>

        {/* Real Clinic Consultation Photo Feature */}
        <div className="mt-8 grid items-center gap-6 overflow-hidden rounded-3xl border border-slate-900/10 bg-white p-4 shadow-sm sm:p-6 lg:grid-cols-12">
          <div className="relative h-52 w-full overflow-hidden rounded-2xl sm:h-60 lg:col-span-5">
            <Image
              src="/images/clinic-care.jpg"
              alt="Doctor consulting a patient at TreevaCare Homeopathy Clinic"
              fill
              className="object-cover"
            />
          </div>
          <div className="space-y-3 lg:col-span-7 lg:px-4">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-700">
              Unhurried 1-on-1 Attention
            </span>
            <h3 className="font-serif text-2xl font-semibold text-[#132238]">
              Personalized Constitutional Care in Every Visit
            </h3>
            <p className="text-sm leading-relaxed text-[#132238]/75">
              Whether you visit our Keshavpuram, Kalyanpur (Kanpur) clinic or join via HD video, our physicians take time
              to understand your complete health history and prepare exact-potency remedies in-house.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold text-emerald-700">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" /> Freshly Dispensed Remedies
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" /> Confidential Case Records
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
