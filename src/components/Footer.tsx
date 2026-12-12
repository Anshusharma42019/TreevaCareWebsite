import { Mail, MapPin, Phone, Clock } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-[#0a1524] pb-16 text-slate-200/80 sm:pb-0">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-14 sm:gap-10 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="col-span-2 text-center md:text-left">
          <div className="flex items-center justify-center gap-2.5 md:justify-start">
            <span className="flex h-12 w-14 items-center justify-center overflow-hidden rounded-xl bg-white p-1 shadow-sm">
              <img
                src="/images/logo-trimmed.png"
                alt="TreevaCare Logo"
                className="h-full w-full object-contain"
              />
            </span>
            <div>
              <span className="block font-serif text-xl font-bold text-white">
                TreevaCare Homeopathy
              </span>
            </div>
          </div>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-slate-200/70 md:mx-0">
            Gentle, individualized classical homeopathy for Ortho, Male Health, and Skin.
            Available both in-clinic and via online video consultations with doorstep
            remedy delivery.
          </p>
        </div>

        <div className="text-left">
          <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Quick Links
          </h4>
          <ul className="mt-4 space-y-2.5 text-xs sm:text-sm">
            <li>
              <a href="#treatments" className="hover:text-white">
                Treatments
              </a>
            </li>
            <li>
              <a href="#doctors" className="hover:text-white">
                Our Doctors
              </a>
            </li>
            <li>
              <a href="#process" className="hover:text-white">
                How It Works
              </a>
            </li>
            <li>
              <a href="#book-appointment" className="hover:text-white">
                Book Appointment
              </a>
            </li>
            <li>
              <a href="#visit-clinic" className="hover:text-white">
                Visit Clinic &amp; Map
              </a>
            </li>
          </ul>
        </div>

        <div className="text-left">
          <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Clinic &amp; Contact
          </h4>
          <ul className="mt-4 space-y-2.5 text-xs sm:text-sm">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>
                Krishna Complex, Keshavpuram, Kalyanpur, near Cylinder Chauraha,
                Kanpur, UP 208019
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-amber-300" />
              <a href="tel:+919235384525" className="hover:text-white">+91 92353 84525</a>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-amber-300" />
              <span className="break-all sm:break-normal">care@treevacare.com</span>
            </li>
            <li className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-amber-300" />
              <span>Mon–Sat: 9:30 AM – 8:00 PM</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 text-center text-xs text-slate-200/50">
        © 2026 TreevaCare Homeopathy. All rights reserved.
      </div>
    </footer>
  );
}
