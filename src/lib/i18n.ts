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
        "Illustrative baseline figures shown for platform demonstration. Live verified figures sync directly from approved association records.",
      studentsSupported: "Students Supported",
      scholarshipsAwarded: "Scholarships Awarded",
      mentorshipSessions: "Mentorship Sessions",
      communityEvents: "Community Initiatives",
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
        "प्लेटफ़ॉर्म प्रदर्शन हेतु सांकेतिक आंकड़े। सत्यापित वास्तविक आंकड़े अनुमोदित संघ अभिलेखों से स्वतः सिंक होते हैं।",
      studentsSupported: "सहायता प्राप्त छात्र",
      scholarshipsAwarded: "वितरित छात्रवृत्ति",
      mentorshipSessions: "मेंटरशिप सत्र",
      communityEvents: "सामुदायिक कार्यक्रम",
    },
  },
};
