import { Language } from "./types";

export const UI_COPY: Record<
  Language,
  {
    associationName: string;
    associationSub: string;
    announcement: string;
    nav: {
      home: string;
      about: string;
      education: string;
      welfare: string;
      community: string;
      opportunities: string;
      donate: string;
      memberPortal: string;
      adminErp: string;
    };
    hero: {
      eyebrow: string;
      headline: string;
      subtext: string;
      ctaPrimary: string;
      ctaSecondary: string;
      ctaDonate: string;
    };
    impact: {
      title: string;
      disclaimer: string;
      studentsSupported: string;
      scholarshipsAwarded: string;
      mentorshipSessions: string;
      communityEvents: string;
    };
    pages: {
      welfare: {
        badge: string;
        headline: string;
        subtext: string;
        ctaSubmit: string;
        ctaTrack: string;
        ctaWomen: string;
        ctaBlood: string;
      };
      community: {
        badge: string;
        headline: string;
        subtext: string;
        ctaPitches: string;
        ctaDirectory: string;
        ctaMentors: string;
      };
      donate: {
        badge: string;
        headline: string;
        subtext: string;
        formHeading: string;
        submitBtn: string;
      };
    };
  }
> = {
  en: {
    associationName: "GT ECA Meena Educational & Welfare Association",
    associationSub: "Jai Meenesh · SANGAM 2026 · One Association, Unlimited Opportunities",
    announcement:
      "SANGAM—2026 Alumni & Student Directory Live (1998–2025 Batches) · 2026–27 Scholarship Window Open",
    nav: {
      home: "Home",
      about: "About",
      education: "Education",
      welfare: "Welfare",
      community: "Community",
      opportunities: "Careers & Events",
      donate: "Transparency & Donate",
      memberPortal: "Member & Student Portal",
      adminErp: "Admin ERP",
    },
    hero: {
      eyebrow: "JAI MEENESH · SANGAM—2026 · EDUCATION & WELFARE",
      headline: "Empowering Education. Building Futures. Strengthening Communities.",
      subtext:
        "The dedicated digital platform for GT ECA Meena Educational & Welfare Association — uniting pass-out seniors (1998+), current seniors, and incoming students with live member profiles, scholarships, welfare aid, mentorship, and career referrals.",
      ctaPrimary: "Explore Initiatives",
      ctaSecondary: "Become a Member",
      ctaDonate: "Contribute to Welfare",
    },
    impact: {
      title: "Verified Community & Educational Impact",
      disclaimer:
        "Live verified figures synced directly from official association records.",
      studentsSupported: "Students Supported",
      scholarshipsAwarded: "Scholarships Awarded",
      mentorshipSessions: "Mentorship Sessions",
      communityEvents: "Community Initiatives",
    },
    pages: {
      welfare: {
        badge: "Confidential Welfare & Aid",
        headline: "Student Welfare & Blood Donor Wing",
        subtext: "Private exam fee, hostel & laptop aid, Women Empowerment Wing, and emergency blood donors.",
        ctaSubmit: "Submit Confidential Request",
        ctaTrack: "Track Case Status",
        ctaWomen: "Women Empowerment Wing",
        ctaBlood: "Blood Donor Network",
      },
      community: {
        badge: "SANGAM—2026 Alumni & Student Network",
        headline: "Directory, Mentors & Ventures",
        subtext: "Connect across Batches 1998–2025, update your profile anytime, or book 1-on-1 mentorship.",
        ctaPitches: "Pitch Feed & Startups",
        ctaDirectory: "Member Directory",
        ctaMentors: "1-on-1 Mentorship",
      },
      donate: {
        badge: "Transparent Corpus & Audit",
        headline: "Contribute & Track Welfare Funds",
        subtext: "Support merit scholarships and emergency aid with verifiable QR receipts and public audits.",
        formHeading: "Make a Verified Contribution",
        submitBtn: "Generate Official QR Receipt",
      },
    },
  },
  hi: {
    associationName: "ईसीए मीणा शैक्षिक एवं कल्याण संघ",
    associationSub: "एक संघ · एक डिजिटल मंच · असीमित अवसर",
    announcement:
      "2026–27 मेधा एवं आवश्यकता छात्रवृत्ति आवेदन प्रारंभ · वार्षिक पूर्व छात्र एवं कल्याण सम्मेलन पंजीकरण खुला",
    nav: {
      home: "मुख्य पृष्ठ",
      about: "संघ परिचय",
      education: "शिक्षा व छात्रवृत्ति",
      welfare: "छात्र कल्याण",
      community: "समुदाय व मेंटरशिप",
      opportunities: "करियर व कार्यक्रम",
      donate: "पारदर्शिता व सहयोग",
      memberPortal: "सदस्य व छात्र पोर्टल",
      adminErp: "प्रशासन ERP",
    },
    hero: {
      eyebrow: "शिक्षा · सशक्तिकरण · जनकल्याण",
      headline: "शिक्षा का सशक्तिकरण। भविष्य का निर्माण। समुदाय की मजबूती।",
      subtext:
        "जीटी ईसीए मीणा शैक्षिक एवं कल्याण संघ के छात्रों, पूर्व छात्रों, अधिकारियों, शिक्षकों और उद्यमियों के लिए एक एकीकृत डिजिटल मंच — छात्रवृत्ति, छात्र सहायता, मार्गदर्शन, करियर अवसर और पारदर्शी सामाजिक विकास।",
      ctaPrimary: "पहल देखें",
      ctaSecondary: "सदस्य बनें",
      ctaDonate: "कल्याण कोष में सहयोग",
    },
    impact: {
      title: "सत्यापित शैक्षिक एवं सामाजिक प्रभाव",
      disclaimer:
        "संघ के आधिकारिक अभिलेखों से सीधे सिंक किए गए वास्तविक आंकड़े।",
      studentsSupported: "सहायता प्राप्त छात्र",
      scholarshipsAwarded: "वितरित छात्रवृत्ति",
      mentorshipSessions: "मेंटरशिप सत्र",
      communityEvents: "सामुदायिक कार्यक्रम",
    },
    pages: {
      welfare: {
        badge: "गोपनीय कल्याण एवं छात्र सहायता",
        headline: "छात्र कल्याण एवं रक्तदाता नेटवर्क",
        subtext: "परीक्षा शुल्क, हॉस्टल व लैपटॉप सहायता, महिला सशक्तिकरण प्रकोष्ठ और आपातकालीन रक्तदाता सहायता।",
        ctaSubmit: "गोपनीय सहायता आवेदन करें",
        ctaTrack: "आवेदन स्थिति देखें",
        ctaWomen: "महिला सशक्तिकरण प्रकोष्ठ",
        ctaBlood: "रक्तदाता नेटवर्क",
      },
      community: {
        badge: "संगम—2026 पूर्व छात्र एवं समुदाय नेटवर्क",
        headline: "सदस्य निर्देशिका, मेंटर एवं स्टार्टअप",
        subtext: "1998–2025 बैच के पूर्व छात्रों से जुड़ें, प्रोफ़ाइल अपडेट करें या 1-ऑन-1 मेंटरशिप बुक करें।",
        ctaPitches: "स्टार्टअप एवं पिच फ़ीड",
        ctaDirectory: "सदस्य निर्देशिका",
        ctaMentors: "1-ऑन-1 मेंटरशिप",
      },
      donate: {
        badge: "पारदर्शी कोष एवं ऑडिट रिपोर्ट",
        headline: "शैक्षिक व कल्याण कोष में सहयोग",
        subtext: "सत्यापित QR रसीद और सार्वजनिक ऑडिट के साथ मेधावी छात्रवृत्ति एवं आपात सहायता को सशक्त बनाएं।",
        formHeading: "सत्यापित योगदान दर्ज करें",
        submitBtn: "आधिकारिक QR रसीद प्राप्त करें",
      },
    },
  },
};
