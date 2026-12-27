export interface Treatment {
  id: string;
  title: string;
  category: "Ortho" | "Male Health" | "Skin";
  shortDesc: string;
  conditions: string[];
  duration: string;
  iconName: "Bone" | "UserCheck" | "Sparkles";
}

export interface Doctor {
  id: string;
  name: string;
  qualification: string;
  specialty: string;
  experience: string;
  languages: string;
  fee: number;
  nextAvailable: string;
  initials: string;
  image: string;
  bio: string;
  registrationNo?: string;
  education?: string;
  clinicTimings?: string;
  consultationDuration?: string;
  patientsTreated?: string;
  conditionsTreated?: string[];
  treatmentApproach?: string;
}

export interface Testimonial {
  id: string;
  patient: string;
  location: string;
  condition: string;
  quote: string;
  rating: number;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const TREATMENTS: Treatment[] = [
  {
    id: "ortho-care",
    title: "Ortho & Joint Care",
    category: "Ortho",
    shortDesc:
      "Natural constitutional homeopathy to relieve joint inflammation, nerve pain, and stiffness—helping you move comfortably without daily painkillers.",
    conditions: [
      "Knee & Joint Arthritis",
      "Cervical & Lumbar Spondylosis",
      "Sciatica & Slip Disc Pain",
      "Gout & Uric Acid",
    ],
    duration: "3–6 Months Plan",
    iconName: "Bone",
  },
  {
    id: "male-health",
    title: "Male Health & Wellness",
    category: "Male Health",
    shortDesc:
      "Discreet, root-cause homeopathic treatment for men's vitality, hormonal balance, stress, and urinary wellness with zero side effects.",
    conditions: [
      "Vitality & Stamina Support",
      "Prostate & Urinary Health",
      "Male Pattern Hair Fall",
      "Stress, Fatigue & Sleep",
    ],
    duration: "2–4 Months Plan",
    iconName: "UserCheck",
  },
  {
    id: "skin-care",
    title: "Skin & Hair Restoration",
    category: "Skin",
    shortDesc:
      "Gentle internal remedies for stubborn skin conditions without topical steroids, harsh chemicals, or rebound flare-ups.",
    conditions: [
      "Eczema & Psoriasis",
      "Hormonal & Cystic Acne",
      "Fungal Infections & Ringworm",
      "Vitiligo & Pigmentation",
    ],
    duration: "3–6 Months Plan",
    iconName: "Sparkles",
  },
];

export const DOCTORS: Doctor[] = [
  {
    id: "dr-ananya-sharma",
    name: "Dr. Deepika Rathore",
    qualification: "BHMS, MD (Hom.)",
    specialty: "Skin & Dermatology Specialist",
    experience: "14+ Years Experience",
    languages: "English, Hindi",
    fee: 200,
    nextAvailable: "Today, 4:30 PM",
    initials: "DR",
    image: "/images/Deepika Rathore.jpeg",
    bio: "Classical constitutional homeopath specializing in eczema, psoriasis, chronic acne, pigmentation, and steroid-free skin recovery.",
    registrationNo: "CCH/DEL-4821",
    education: "Nehru Homoeopathic Medical College, New Delhi",
    clinicTimings: "Mon–Sat • 10:00 AM – 6:30 PM",
    consultationDuration: "30–40 Min Detailed Case-Taking",
    patientsTreated: "5,400+ Skin & Hair Cases",
    conditionsTreated: [
      "Eczema & Dermatitis",
      "Psoriasis",
      "Hormonal & Cystic Acne",
      "Vitiligo & Pigmentation",
      "Alopecia & Hair Fall",
    ],
    treatmentApproach:
      "Begins with a detailed skin & trigger history, stops steroid dependency gradually, and prescribes constitutional internal remedies that calm inflammation and prevent rebound flare-ups.",
  },
  {
    id: "dr-rohan-verma",
    name: "Dr. Satyam Vaishya",
    qualification: "BHMS, PG Dip. (Clinical Hom.)",
    specialty: "Male Health & Wellness Specialist",
    experience: "11+ Years Experience",
    languages: "English, Hindi, Marathi",
    fee: 200,
    nextAvailable: "Today, 6:00 PM",
    initials: "SV",
    image: "/images/Satyam Vaishya.jpeg",
    bio: "Dedicated to discreet men's health consultations—covering vitality, stamina, prostate care, and stress-related fatigue.",
    registrationNo: "CCH/MH-6194",
    education: "CMP Homoeopathic Medical College, Mumbai",
    clinicTimings: "Mon–Sat • 11:00 AM – 8:00 PM",
    consultationDuration: "30 Min Private Consultation",
    patientsTreated: "4,100+ Men's Wellness Cases",
    conditionsTreated: [
      "Vitality & Stamina",
      "Prostate & Urinary Care",
      "Male Pattern Hair Fall",
      "Stress & Sleep Disorders",
      "Chronic Fatigue",
    ],
    treatmentApproach:
      "Conducts 100% private, unhurried 1-on-1 consultations focusing on stress, sleep, hormonal balance, and energy—using gentle, non-habit-forming homeopathic drops.",
  },
  {
    id: "dr-meera-nair",
    name: "Dr. Satyendra Singh",
    qualification: "BHMS, MD (Repertory)",
    specialty: "Ortho & Joint Care Specialist",
    experience: "16+ Years Experience",
    languages: "English, Hindi, Malayalam",
    fee: 200,
    nextAvailable: "Tomorrow, 10:30 AM",
    initials: "SS",
    image: "/images/Satyendra Singh.jpeg",
    bio: "Senior consultant with deep expertise in osteoarthritis, sciatica, cervical spondylosis, and chronic joint mobility.",
    registrationNo: "CCH/KL-3309",
    education: "Govt. Homoeopathic Medical College, Kozhikode",
    clinicTimings: "Mon–Sat • 9:30 AM – 5:30 PM",
    consultationDuration: "35–45 Min Orthopedic Review",
    patientsTreated: "6,200+ Joint & Spine Cases",
    conditionsTreated: [
      "Knee Osteoarthritis",
      "Sciatica & Nerve Pain",
      "Cervical & Lumbar Spondylosis",
      "Gout & Uric Acid",
      "Frozen Shoulder",
    ],
    treatmentApproach:
      "Evaluates joint mobility, posture, and pain patterns to match precise repertory remedies that ease nerve compression, reduce stiffness, and cut down reliance on daily painkillers.",
  },
];

export const CARE_PROCESS = [
  {
    step: "01",
    title: "Private Case-Taking",
    description:
      "A 30–40 minute confidential consultation exploring your Ortho, Male Health, or Skin symptoms, medical history, and lifestyle triggers.",
  },
  {
    step: "02",
    title: "Personalized Homeopathic Remedy",
    description:
      "Your doctor selects a precise, 100% natural, steroid-free remedy tailored to your constitution—available in-clinic or discreetly doorstep-delivered.",
  },
  {
    step: "03",
    title: "Guided Follow-Ups & Lasting Relief",
    description:
      "Regular progress check-ins and potency adjustments to ensure steady, root-cause healing rather than temporary painkillers or creams.",
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    id: "t1",
    patient: "Priya Malhotra",
    location: "Delhi NCR",
    condition: "Skin — Chronic Eczema",
    quote:
      "After years of steroid creams giving only temporary relief, Dr. Deepika's treatment cleared my skin gently within 4 months. My itching is completely gone.",
    rating: 5,
  },
  {
    id: "t2",
    patient: "Rajesh Kulkarni",
    location: "Pune",
    condition: "Ortho — Knee Arthritis & Sciatica",
    quote:
      "Climbing stairs used to be painful every morning. With Dr. Satyendra's ortho homeopathy plan, my knee stiffness reduced dramatically without daily painkillers.",
    rating: 5,
  },
  {
    id: "t3",
    patient: "Vikram S.",
    location: "Bengaluru",
    condition: "Male Health & Vitality",
    quote:
      "The video consultation with Dr. Satyam was completely private and comfortable. My energy, sleep, and overall confidence improved naturally within weeks.",
    rating: 5,
  },
];

export const FAQS: FaqItem[] = [
  {
    question: "Can homeopathy really help with Ortho pain like arthritis and sciatica?",
    answer:
      "Yes. Constitutional homeopathy reduces underlying joint and nerve inflammation, eases morning stiffness, and supports long-term mobility without the stomach or kidney side effects of frequent painkillers.",
  },
  {
    question: "Are Male Health consultations kept 100% private and confidential?",
    answer:
      "Absolutely. Whether you choose an Online Video Call or In-Clinic Visit, your case details are strictly confidential, and doorstep medicine kits are shipped in plain, discreet packaging.",
  },
  {
    question: "How does TreevaCare treat Skin problems without steroids?",
    answer:
      "Steroid creams only suppress rashes temporarily. Our skin remedies address the internal immune and gut triggers behind eczema, psoriasis, fungal infections, and acne for lasting clear skin.",
  },
  {
    question: "How long does treatment usually take to show results?",
    answer:
      "Many patients notice initial relief in pain, energy, or skin itching within 3–6 weeks. Long-standing chronic conditions typically follow a structured 3–6 month recovery plan.",
  },
];

export const TIME_SLOTS = {
  Morning: ["09:30 AM", "10:15 AM", "11:00 AM", "11:45 AM"],
  Afternoon: ["02:00 PM", "02:45 PM", "03:30 PM", "04:15 PM"],
  Evening: ["05:30 PM", "06:15 PM", "07:00 PM", "07:45 PM"],
};
