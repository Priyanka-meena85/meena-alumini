"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Award,
  BadgeCheck,
  Bell,
  BookOpen,
  Briefcase,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  GraduationCap,
  HeartHandshake,
  HelpCircle,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  MessageSquarePlus,
  Phone,
  Printer,
  QrCode,
  Receipt,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { usePlatform } from "@/components/PlatformContext";
import { QrCodeMatrix } from "@/components/QrCodeMatrix";
import { EcaLogo } from "@/components/EcaLogo";
import {
  ApprovalStatus,
  ComplaintRecord,
  Member,
  MemberProfessionGroup,
  MembershipCategory,
  ScholarshipApplication,
  WelfareRequest,
} from "@/lib/types";

type PanelMode = "alumni" | "student";
type MemberTab = "overview" | "applications" | "mentorship" | "notifications" | "register";

const SCHOLARSHIP_PIPELINE: ScholarshipApplication["status"][] = [
  "Submitted",
  "Under Review",
  "Committee Verified",
  "Approved",
  "Disbursed",
];

const WELFARE_PIPELINE: WelfareRequest["status"][] = [
  "Submitted",
  "Assigned",
  "Verification",
  "Approved",
  "Resolved",
];

const DEPARTMENTS = ["CSE", "ECE", "Mechanical", "Civil", "Electrical", "IT", "Other"] as const;
const DEGREES = ["B.Tech", "M.Tech", "Ph.D.", "Diploma"] as const;
const GENDERS = ["Male", "Female", "Other", "Prefer not to say"] as const;
const COMPLAINT_CATEGORIES: ComplaintRecord["category"][] = [
  "Membership",
  "Scholarship",
  "Portal Issue",
  "Governance",
];

const PROFESSION_GROUPS: MemberProfessionGroup[] = [
  "Engineer",
  "Government Officer",
  "Entrepreneur",
  "Teacher / Professor",
  "Doctor",
  "Corporate Professional",
  "Student",
];

const MEMBERSHIP_CATEGORIES: MembershipCategory[] = [
  "Alumni Member",
  "Life Member",
  "Student Member",
  "Patron Member",
  "Honorary Fellow",
];

function getStatusNoticeCopy(status: ApprovalStatus): {
  headline: string;
  explanation: string;
  nextStep: string;
} {
  switch (status) {
    case "Pending":
      return {
        headline: "Verification Pending — Digital ID Inactive",
        explanation:
          "Your registration has been logged in the centralized Association CRM and is awaiting Membership Coordinator review.",
        nextStep:
          "Once approved by the committee, your QR Digital Member ID Card and printable Membership Certificate will activate here automatically.",
      };
    case "Rejected":
      return {
        headline: "Application Not Approved — Digital ID Inactive",
        explanation:
          "This membership profile is currently marked Rejected by the verification desk, so the active QR ID Card is withheld.",
        nextStep:
          "Review the recorded reason below, update your profile details if needed, or raise a Membership ticket in the Support Desk tab.",
      };
    case "Suspended":
      return {
        headline: "Membership Temporarily Suspended",
        explanation:
          "Your Digital Member ID Card and verification seal are temporarily paused pending committee review.",
        nextStep:
          "Please contact the Association Governance desk or submit a support ticket in Notifications & Support Desk.",
      };
    case "Blocked":
      return {
        headline: "Account Blocked — Access Restricted",
        explanation:
          "This membership ID has been blocked by an administrator. Public QR verification and certificate printing are disabled.",
        nextStep: "Reach out to the General Secretary or Membership Coordinator for formal clarification.",
      };
    case "Deactivated":
      return {
        headline: "Membership Deactivated",
        explanation:
          "This profile is currently deactivated and excluded from active Digital ID issuance.",
        nextStep: "Submit a reactivation request through the Notifications & Support Desk tab.",
      };
    default:
      return {
        headline: "Digital ID Inactive",
        explanation: "Digital ID credentials require Approved membership status.",
        nextStep: "Contact the Membership Coordinator for assistance.",
      };
  }
}

export default function MemberPortalPage() {
  const {
    db,
    isLoaded,
    session,
    loginMember,
    signupMember,
    logout,
    activeMemberId,
    setActiveMemberId,
    mutatePlatform,
    notify,
  } = usePlatform();

  const [panelMode, setPanelMode] = useState<PanelMode>("alumni");
  const [activeTab, setActiveTab] = useState<MemberTab>("overview");
  const [showCertificateModal, setShowCertificateModal] = useState(false);

  // Sync initial panelMode, tab, and member selection with URL query parameters
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const panelParam = params.get("panel");
    const tabParam = params.get("tab");
    const memberParam = params.get("member");
    const editParam = params.get("edit");

    if (memberParam) {
      setActiveMemberId(memberParam);
    }
    if (panelParam === "student") {
      setPanelMode("student");
      setActiveTab("applications");
    } else if (panelParam === "alumni") {
      setPanelMode("alumni");
      setActiveTab("overview");
    }
    if (tabParam === "register") {
      setActiveTab("register");
    }
    if (editParam === "1") {
      setActiveTab("overview");
      setIsEditingProfile(true);
    }
  }, [setActiveMemberId]);

  // Account Sign-In / Claim State
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginClaimOtp, setLoginClaimOtp] = useState("");
  const [showClaimOtp, setShowClaimOtp] = useState(false);
  const [demoLoginBusy, setDemoLoginBusy] = useState<string | null>(null);

  // Inline Edit Profile state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [inlineEditOtp, setInlineEditOtp] = useState("2026");
  const [editForm, setEditForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    department: "",
    admissionYear: "",
    passingYear: "",
    degree: "",
    academicPercentage: "",
    familyIncomeInr: "",
    occupation: "",
    organization: "",
    designation: "",
    professionGroup: "Engineer" as MemberProfessionGroup,
    address: "",
    city: "",
    state: "",
    linkedinUrl: "",
    skillsText: "",
    bio: "",
    isMentor: false,
    isBloodDonor: false,
    bloodGroup: "",
    privacyPublicDirectory: true,
  });

  // Full Registration & Signup Form State
  const [regForm, setRegForm] = useState({
    fullName: "",
    gender: "Male",
    dateOfBirth: "",
    phone: "",
    mobileVerified: false,
    email: "",
    emailVerified: false,
    password: "",
    college: "GT ECA Meena Educational & Welfare Association",
    department: "CSE",
    admissionYear: "2022",
    passingYear: "2026",
    degree: "B.Tech",
    academicPercentage: "",
    familyIncomeInr: "",
    occupation: "",
    organization: "",
    designation: "",
    professionGroup: "Engineer" as MemberProfessionGroup,
    category: "Alumni Member" as MembershipCategory,
    address: "",
    city: "",
    state: "Rajasthan",
    linkedinUrl: "",
    skillsText: "",
    bio: "",
    isMentor: false,
    isBloodDonor: false,
    bloodGroup: "O+",
    privacyPublicDirectory: true,
  });
  const [isSubmittingReg, setIsSubmittingReg] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  // Support / Complaint Desk state
  const [ticketForm, setTicketForm] = useState({
    subject: "",
    category: "Membership" as ComplaintRecord["category"],
    description: "",
  });
  const [isSubmittingTicket, setIsSubmittingTicket] = useState(false);
  const [ticketError, setTicketError] = useState<string | null>(null);

  const activeMember = useMemo(() => {
    return db.members.find((m) => m.id === activeMemberId) ?? db.members[0];
  }, [db.members, activeMemberId]);

  // Keep inline edit form synchronized when switching activeMember
  useEffect(() => {
    if (!activeMember) return;
    setEditForm({
      fullName: activeMember.fullName || "",
      phone: activeMember.phone === "Verified" ? "" : activeMember.phone || "",
      email: activeMember.email === "masked@ecameena.org" ? "" : activeMember.email || "",
      department: activeMember.department || "CSE",
      admissionYear: activeMember.admissionYear || "2020",
      passingYear: activeMember.passingYear || activeMember.batchYear || "2024",
      degree: activeMember.degree || "B.Tech",
      academicPercentage:
        typeof activeMember.academicPercentage === "number" ? String(activeMember.academicPercentage) : "",
      familyIncomeInr:
        typeof activeMember.familyIncomeInr === "number" ? String(activeMember.familyIncomeInr) : "",
      occupation: activeMember.occupation || "",
      organization: activeMember.organization || "",
      designation: activeMember.designation || "",
      professionGroup: activeMember.professionGroup || "Engineer",
      address: activeMember.address || "",
      city: activeMember.city || "",
      state: activeMember.state || "",
      linkedinUrl: activeMember.linkedinUrl || "",
      skillsText: (activeMember.skills || []).join(", "),
      bio: activeMember.bio || "",
      isMentor: Boolean(activeMember.isMentor),
      isBloodDonor: Boolean(activeMember.isBloodDonor),
      bloodGroup: activeMember.bloodGroup || "",
      privacyPublicDirectory: activeMember.privacyPublicDirectory,
    });
  }, [activeMember]);

  const memberScholarships = useMemo(() => {
    if (!activeMember) return [];
    return db.scholarshipApplications.filter(
      (app) => app.memberId === activeMember.id || app.studentName.toLowerCase() === activeMember.fullName.toLowerCase()
    );
  }, [db.scholarshipApplications, activeMember]);

  const memberWelfareRequests = useMemo(() => {
    if (!activeMember) return [];
    return db.welfareRequests.filter(
      (req) => req.memberId === activeMember.id || req.studentName.toLowerCase() === activeMember.fullName.toLowerCase()
    );
  }, [db.welfareRequests, activeMember]);

  const memberMentorships = useMemo(() => {
    if (!activeMember) return [];
    return db.mentorshipBookings.filter(
      (b) =>
        b.studentName.toLowerCase() === activeMember.fullName.toLowerCase() ||
        b.mentorName.toLowerCase() === activeMember.fullName.toLowerCase()
    );
  }, [db.mentorshipBookings, activeMember]);

  const memberEventPasses = useMemo(() => {
    if (!activeMember) return [];
    return db.eventRegistrations.filter(
      (ev) => ev.memberId === activeMember.id || ev.attendeeName.toLowerCase() === activeMember.fullName.toLowerCase()
    );
  }, [db.eventRegistrations, activeMember]);

  const memberDonations = useMemo(() => {
    if (!activeMember) return [];
    return db.donations.filter(
      (d) => !d.isAnonymous && d.donorName.toLowerCase() === activeMember.fullName.toLowerCase()
    );
  }, [db.donations, activeMember]);

  const memberNotifications = useMemo(() => {
    if (!activeMember) return [];
    return db.notifications.filter((n) => n.recipientTarget === activeMember.id);
  }, [db.notifications, activeMember]);

  const unreadNotificationsCount = useMemo(() => {
    return memberNotifications.filter((n) => !n.read).length;
  }, [memberNotifications]);

  const memberComplaints = useMemo(() => {
    if (!activeMember) return [];
    return db.complaints.filter((c) => c.memberId === activeMember.id);
  }, [db.complaints, activeMember]);

  const handlePanelSwitch = (mode: PanelMode) => {
    setPanelMode(mode);
    if (mode === "student") {
      setActiveTab("applications");
    } else {
      setActiveTab("overview");
    }
  };

  const handleAccountLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = loginIdentifier.trim();
    if (!id) {
      notify("Enter your Name, Mobile, Email, or Member ID.");
      return;
    }
    const res = await loginMember(id, {
      password: loginPassword.trim() || undefined,
      otp: showClaimOtp ? loginClaimOtp.trim() : undefined,
      newPassword: showClaimOtp && loginPassword.trim().length >= 6 ? loginPassword.trim() : undefined,
    });
    if (!res.ok) {
      if (res.error?.toLowerCase().includes("not set a password")) {
        setShowClaimOtp(true);
      }
      notify(res.error || "Sign-in failed.");
      return;
    }
    notify("Signed in to your Member & Student Portal.");
    setLoginIdentifier("");
    setLoginPassword("");
    setLoginClaimOtp("");
    setShowClaimOtp(false);
    setActiveTab("overview");
  };

  type DemoMemberPreset =
    | "student_2022"
    | "student_2025"
    | "alumni_mentor"
    | "final_year_founder"
    | "life_member";

  const handleDemoMemberLogin = async (preset: DemoMemberPreset) => {
    setDemoLoginBusy(preset);
    try {
      const loginExistingOrClaim = async (id: string) => {
        let res = await loginMember(id, { otp: "2026" });
        if (!res.ok) {
          res = await loginMember(id, { password: "Showcase@2026" });
        }
        return res;
      };

      if (preset === "student_2022") {
        const targetId =
          db.members.find((m) => m.id === "SGM-2022-0449")?.id ??
          db.members.find((m) => m.category === "Student Member")?.id ??
          "SGM-2022-0449";
        const res = await loginExistingOrClaim(targetId);
        if (!res.ok) {
          setLoginIdentifier(targetId);
          notify(res.error || `Enter password for ${targetId} above.`);
          return;
        }
        setActiveMemberId(targetId);
        setPanelMode("student");
        setActiveTab("applications");
        notify("Showcase Login: Student Member (Batch 2022 · Priyanka Meena) with Matched Scholarships.");
        return;
      }

      if (preset === "student_2025") {
        const batch2025 = db.members.find((m) => m.batchYear === "2025");
        const targetId = batch2025?.id ?? "SGM-2022-0449";
        const res = await loginExistingOrClaim(targetId);
        if (!res.ok) {
          setLoginIdentifier(targetId);
          notify(res.error || `Enter password for ${targetId} above.`);
          return;
        }
        setActiveMemberId(targetId);
        setPanelMode("student");
        setActiveTab("overview");
        notify(`Showcase Login: Student Member (${batch2025?.fullName || targetId} · Batch 2025).`);
        return;
      }

      if (preset === "alumni_mentor") {
        const targetId = db.mentors[0]?.memberId || "SGM-1998-0001";
        const res = await loginExistingOrClaim(targetId);
        if (!res.ok) {
          setLoginIdentifier(targetId);
          notify(res.error || `Enter password for ${targetId} above.`);
          return;
        }
        const mentorMember = db.members.find((m) => m.id === targetId);
        setActiveMemberId(targetId);
        setPanelMode("alumni");
        setActiveTab("overview");
        notify(`Showcase Login: Verified Alumni Mentor (${mentorMember?.fullName || targetId}).`);
        return;
      }

      const isFounder = preset === "final_year_founder";
      const demoEmail = isFounder
        ? "founder.demo2026@ecameena.org"
        : "lifemember.demo2026@ecameena.org";
      const demoPhone = isFounder ? "+91 98290 20261" : "+91 98290 20262";

      let res = await loginMember(demoEmail, { password: "Showcase@2026" });
      if (!res.ok) {
        const signupRes = await signupMember(
          isFounder
            ? {
                fullName: "Aarav Meena",
                email: demoEmail,
                phone: demoPhone,
                password: "Showcase@2026",
                department: "CSE",
                admissionYear: "2022",
                passingYear: "2026",
                degree: "B.Tech",
                category: "Student Member",
                city: "Ajmer",
                state: "Rajasthan",
                occupation: "Final-Year Startup Founder",
                organization: "CampusGrid Innovation Lab",
                designation: "Final-Year Founder & Product Lead",
                academicPercentage: 86.5,
                familyIncomeInr: 240000,
              }
            : {
                fullName: "Er. Vikram Singh Meena",
                email: demoEmail,
                phone: demoPhone,
                password: "Showcase@2026",
                department: "ECE",
                admissionYear: "2008",
                passingYear: "2012",
                degree: "B.Tech",
                category: "Life Member",
                city: "Jaipur",
                state: "Rajasthan",
                occupation: "Senior Engineering Manager",
                organization: "Public Sector & Tech Advisory",
                designation: "Principal Engineer · Life Member",
              }
        );
        if (!signupRes.ok) {
          res = await loginMember(demoEmail, { password: "Showcase@2026" });
          if (!res.ok) {
            notify(signupRes.error || res.error || "Showcase login could not complete.");
            return;
          }
        } else if (signupRes.member) {
          setActiveMemberId(signupRes.member.id);
        }
      }

      if (isFounder) {
        setPanelMode("student");
        setActiveTab("applications");
        notify("Showcase Login: Final-Year Startup Founder (Batch 2026 · Eligible Scholarships Loaded).");
      } else {
        setPanelMode("alumni");
        setActiveTab("overview");
        notify("Showcase Login: Life Member & Alumni Mentor Dashboard.");
      }
    } finally {
      setDemoLoginBusy(null);
    }
  };

  const needsEditAuth =
    !session || (session.kind === "member" && session.memberId !== activeMember?.id);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMember) return;
    setIsSavingProfile(true);

    if (needsEditAuth) {
      const authRes = await loginMember(activeMember.id, inlineEditOtp.trim() || "2026");
      if (!authRes.ok) {
        setIsSavingProfile(false);
        notify(authRes.error || "Please enter valid OTP (2026) to verify ownership.");
        return;
      }
    }

    const skills = editForm.skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const updates: Record<string, unknown> = {
      fullName: editForm.fullName.trim(),
      department: editForm.department.trim() || activeMember.department,
      admissionYear: editForm.admissionYear.trim() || activeMember.admissionYear,
      passingYear: editForm.passingYear.trim() || activeMember.passingYear,
      batchYear: editForm.passingYear.trim() || activeMember.batchYear,
      degree: editForm.degree.trim() || activeMember.degree,
      qualification: `${editForm.degree.trim() || "B.Tech"} (${editForm.department.trim() || activeMember.department})`,
      academicPercentage: editForm.academicPercentage.trim() ? Number(editForm.academicPercentage) : undefined,
      familyIncomeInr: editForm.familyIncomeInr.trim() ? Number(editForm.familyIncomeInr) : undefined,
      occupation: editForm.occupation.trim(),
      organization: editForm.organization.trim(),
      designation: editForm.designation.trim(),
      professionGroup: editForm.professionGroup,
      address: editForm.address.trim() || undefined,
      city: editForm.city.trim(),
      state: editForm.state.trim(),
      linkedinUrl: editForm.linkedinUrl.trim() || undefined,
      skills,
      bio: editForm.bio.trim(),
      isMentor: editForm.isMentor,
      isBloodDonor: editForm.isBloodDonor,
      bloodGroup: editForm.bloodGroup.trim() || undefined,
      privacyPublicDirectory: editForm.privacyPublicDirectory,
    };
    if (editForm.phone.trim()) updates.phone = editForm.phone.trim();
    if (editForm.email.trim()) updates.email = editForm.email.trim();

    const res = await mutatePlatform("member_update_self", {
      id: activeMember.id,
      updates,
    });
    setIsSavingProfile(false);
    if (res.ok) {
      setIsEditingProfile(false);
      notify("Profile details updated & synced to directory.");
    }
  };

  const handleDownloadReceipt = (title: string, lines: string[], filename: string) => {
    const content = [
      "============================================================",
      "ECA MEENA EDUCATIONAL & WELFARE ASSOCIATION",
      `OFFICIAL DIGITAL RECEIPT — ${title}`,
      "============================================================",
      ...lines,
      "------------------------------------------------------------",
      "Verify authenticity online at /verify/<CODE>",
      `Generated: ${new Date().toISOString().slice(0, 10)}`,
      "============================================================",
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Downloaded ${filename}`);
  };

  const handleVerifyRegMobileOtp = () => {
    if (regForm.phone.trim().length < 8) {
      notify("Enter a valid mobile number (at least 8 characters) before verifying OTP.");
      return;
    }
    setRegForm((prev) => ({ ...prev, mobileVerified: true }));
    notify("Mobile verified.");
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    if (!regForm.phone.trim() && !regForm.email.trim()) {
      setRegError("Please enter at least a mobile number or an email address.");
      return;
    }
    setIsSubmittingReg(true);

    const skills = regForm.skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const passingYear = regForm.passingYear.trim() || regForm.admissionYear.trim() || "2026";
    const admissionYear = regForm.admissionYear.trim() || "2022";

    const payload: Record<string, unknown> = {
      fullName: regForm.fullName.trim(),
      gender: regForm.gender,
      dateOfBirth: regForm.dateOfBirth || undefined,
      phone: regForm.phone.trim(),
      mobileVerified: regForm.mobileVerified,
      email: regForm.email.trim(),
      emailVerified: regForm.emailVerified,
      password: regForm.password.trim().length >= 6 ? regForm.password.trim() : undefined,
      college: regForm.college.trim() || "GT ECA Meena Educational & Welfare Association",
      department: regForm.department,
      admissionYear,
      passingYear,
      batchYear: passingYear,
      degree: regForm.degree,
      qualification: `${regForm.degree} (${regForm.department})`,
      academicPercentage: regForm.academicPercentage.trim() ? Number(regForm.academicPercentage) : undefined,
      familyIncomeInr: regForm.familyIncomeInr.trim() ? Number(regForm.familyIncomeInr) : undefined,
      occupation: regForm.occupation.trim() || "Member",
      organization: regForm.organization.trim() || "GT ECA Meena Association",
      designation: regForm.designation.trim() || "Member",
      professionGroup: regForm.professionGroup,
      category: regForm.category,
      address: regForm.address.trim() || undefined,
      city: regForm.city.trim() || "Ajmer",
      state: regForm.state.trim() || "Rajasthan",
      linkedinUrl: regForm.linkedinUrl.trim() || undefined,
      skills,
      bio: regForm.bio.trim(),
      isMentor: regForm.isMentor,
      isBloodDonor: regForm.isBloodDonor,
      privacyPublicDirectory: regForm.privacyPublicDirectory,
    };
    if (regForm.isBloodDonor && regForm.bloodGroup) {
      payload.bloodGroup = regForm.bloodGroup;
    }

    const res = await mutatePlatform("register_member", payload);
    setIsSubmittingReg(false);

    if (!res.ok) {
      setRegError(res.error || "Unable to complete registration. Please check all required fields.");
      return;
    }

    if (res.data?.member) {
      const created = res.data.member as Member;
      setActiveMemberId(created.id);
      if (created.category === "Student Member") {
        setPanelMode("student");
      } else {
        setPanelMode("alumni");
      }
      notify(`Registration submitted! Assigned ID ${created.id} (Status: ${created.status}).`);
      setActiveTab("overview");
      setRegForm({
        fullName: "",
        gender: "Male",
        dateOfBirth: "",
        phone: "",
        mobileVerified: false,
        email: "",
        emailVerified: false,
        password: "",
        college: "GT ECA Meena Educational & Welfare Association",
        department: "CSE",
        admissionYear: "2022",
        passingYear: "2026",
        degree: "B.Tech",
        academicPercentage: "",
        familyIncomeInr: "",
        occupation: "",
        organization: "",
        designation: "",
        professionGroup: "Engineer",
        category: "Alumni Member",
        address: "",
        city: "",
        state: "Rajasthan",
        linkedinUrl: "",
        skillsText: "",
        bio: "",
        isMentor: false,
        isBloodDonor: false,
        bloodGroup: "O+",
        privacyPublicDirectory: true,
      });
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    const res = await mutatePlatform("mark_notification_read", { id });
    if (res.ok) {
      notify("Notification marked as read.");
    }
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMember) return;
    setTicketError(null);
    if (ticketForm.subject.trim().length < 3 || ticketForm.description.trim().length < 8) {
      setTicketError("Please enter a subject (min 3 chars) and description (min 8 chars).");
      return;
    }
    setIsSubmittingTicket(true);
    const res = await mutatePlatform("submit_complaint", {
      memberId: activeMember.id,
      memberName: activeMember.fullName,
      subject: ticketForm.subject.trim(),
      category: ticketForm.category,
      description: ticketForm.description.trim(),
    });
    setIsSubmittingTicket(false);
    if (!res.ok) {
      setTicketError(res.error || "Could not submit support ticket.");
      return;
    }
    notify("Support ticket submitted to the Association Helpdesk.");
    setTicketForm({
      subject: "",
      category: "Membership",
      description: "",
    });
  };

  const tabs: { id: MemberTab; label: string; icon: React.ReactNode; badge?: number }[] = useMemo(() => {
    const allTabs: Record<MemberTab, { id: MemberTab; label: string; icon: React.ReactNode; badge?: number }> = {
      overview: {
        id: "overview",
        label: panelMode === "student" ? "Student ID & Profile" : "Overview, Digital ID & Profile",
        icon: <QrCode className="w-4 h-4" />,
      },
      applications: {
        id: "applications",
        label: "Scholarships & Welfare Tracker",
        icon: <FileText className="w-4 h-4" />,
        badge: memberScholarships.length + memberWelfareRequests.length,
      },
      mentorship: {
        id: "mentorship",
        label: "Mentorship, Events & Receipts",
        icon: <CalendarCheck className="w-4 h-4" />,
        badge: memberMentorships.length + memberEventPasses.length + memberDonations.length,
      },
      notifications: {
        id: "notifications",
        label: "Notifications & Support Desk",
        icon: <Bell className="w-4 h-4" />,
        badge: unreadNotificationsCount + memberComplaints.length,
      },
      register: {
        id: "register",
        label: "Register as Alumni / Member",
        icon: <UserPlus className="w-4 h-4" />,
      },
    };

    if (panelMode === "student") {
      return [
        allTabs.applications,
        allTabs.mentorship,
        allTabs.overview,
        allTabs.notifications,
        allTabs.register,
      ];
    }

    return [
      allTabs.overview,
      allTabs.applications,
      allTabs.mentorship,
      allTabs.notifications,
      allTabs.register,
    ];
  }, [
    panelMode,
    memberScholarships.length,
    memberWelfareRequests.length,
    memberMentorships.length,
    memberEventPasses.length,
    memberDonations.length,
    unreadNotificationsCount,
    memberComplaints.length,
  ]);

  const studentDemoMember = useMemo(
    () => db.members.find((m) => m.category === "Student Member"),
    [db.members]
  );

  return (
    <div className="bg-ivory text-navy min-h-screen">
      {/* Header Banner with Panel Mode Switcher */}
      <section className="no-print bg-navy text-ivory py-10 border-b-4 border-gold">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-gold">
                {panelMode === "student" ? (
                  <>
                    <GraduationCap className="w-4 h-4" />
                    Panel 04 · Student Portal &amp; Welfare Hub
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4" />
                    Panel 03 · Alumni &amp; Member CRM Portal
                  </>
                )}
              </span>
              <h1 className="font-editorial text-3xl sm:text-4xl font-bold mt-2">
                {panelMode === "student"
                  ? "Student Welfare, Scholarship & Mentorship Panel"
                  : "Alumni & Member Self-Service Portal"}
              </h1>
              <p className="text-ivory/80 max-w-2xl mt-2 text-sm sm:text-base leading-relaxed">
                {panelMode === "student"
                  ? "Track live scholarship verification pipelines, confidential welfare aid requests, 1-on-1 alumni mentorship bookings, QR event passes, and your Student ID."
                  : "Access your status-gated Smart Digital ID Card, printable Association Certificate, self-service profile meter, CRM registration, and support desk."}
              </p>
            </div>

            {/* Panel Mode Switcher */}
            <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
              <div
                className="inline-flex rounded-xl bg-navy-deep p-1 border border-gold/40"
                role="group"
                aria-label="Switch between Alumni / Member Panel and Student Panel"
              >
                <button
                  type="button"
                  onClick={() => handlePanelSwitch("alumni")}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    panelMode === "alumni"
                      ? "bg-gold text-navy"
                      : "text-ivory/80 hover:text-ivory"
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  Alumni / Member Panel
                </button>
                <button
                  type="button"
                  onClick={() => handlePanelSwitch("student")}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    panelMode === "student"
                      ? "bg-gold text-navy"
                      : "text-ivory/80 hover:text-ivory"
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  Student Panel
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab("register")}
                  className="btn-gold px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Register as Alumni / Member
                </button>
                {activeMember && activeMember.status === "Approved" && (
                  <Link
                    href={`/verify/${encodeURIComponent(activeMember.id)}`}
                    className="btn-outline-ivory px-3.5 py-2 rounded-lg text-xs inline-flex items-center gap-1.5"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-gold" />
                    Public QR Verification
                  </Link>
                )}
                {session?.kind === "member" && (
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="px-3 py-2 rounded-lg border border-gold/50 text-xs font-semibold text-gold hover:bg-gold hover:text-navy transition-colors cursor-pointer"
                  >
                    Verified ({session.memberId}) · Sign Out
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Account Identity Switcher & Student / Alumni Sign-In Bar */}
      <section className="no-print bg-ivory-soft border-b border-navy/15 py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-3">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            {/* Active Profile Switcher */}
            <div className="lg:col-span-5 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-center gap-2 shrink-0">
                <span className="w-8 h-8 rounded-lg bg-navy text-gold flex items-center justify-center border border-gold/50">
                  <Users className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-[11px] uppercase tracking-wider font-bold text-navy/65">SANGAM—2026 Directory</p>
                  <p className="text-xs font-semibold text-navy">Select Member / Student</p>
                </div>
              </div>
              <select
                aria-label="Switch active member profile"
                value={activeMember?.id ?? ""}
                onChange={(e) => setActiveMemberId(e.target.value)}
                className="flex-1 bg-ivory border border-navy/25 rounded-lg px-3 py-2 text-sm font-semibold text-navy focus:outline-none focus:border-gold"
              >
                {db.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} — {m.id} ({m.category} · Batch {m.batchYear})
                  </option>
                ))}
              </select>
            </div>

            {/* Password Sign In & SANGAM Profile Claim */}
            <div className="lg:col-span-7">
              <form onSubmit={handleAccountLogin} className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-[180px] bg-ivory border border-navy/20 rounded-lg px-3 py-1.5">
                  <KeyRound className="w-4 h-4 text-gold-deep shrink-0" />
                  <input
                    type="text"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="Name, Mobile, Email, or ID"
                    className="w-full bg-transparent text-xs sm:text-sm text-navy placeholder:text-navy/45 focus:outline-none"
                  />
                </div>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder={showClaimOtp ? "Set New Password (6+ chars)" : "Account Password"}
                  className="w-40 sm:w-44 bg-ivory border border-navy/20 rounded-lg px-3 py-2 text-xs sm:text-sm text-navy placeholder:text-navy/45 focus:outline-none focus:border-gold"
                />
                {showClaimOtp && (
                  <input
                    type="text"
                    value={loginClaimOtp}
                    onChange={(e) => setLoginClaimOtp(e.target.value)}
                    placeholder="Claim OTP"
                    className="w-24 bg-ivory border border-gold rounded-lg px-2.5 py-2 text-xs font-bold text-navy focus:outline-none"
                  />
                )}
                <button type="submit" className="btn-navy px-4 py-2 rounded-lg text-xs shrink-0 cursor-pointer">
                  {showClaimOtp ? "Claim & Set Password" : "Sign In"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowClaimOtp((v) => !v)}
                  className="btn-outline-navy px-3 py-2 rounded-lg text-xs shrink-0 cursor-pointer"
                >
                  {showClaimOtp ? "Use Password" : "Claim SANGAM ID"}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("register")}
                  className="btn-gold px-3 py-2 rounded-lg text-xs shrink-0 cursor-pointer"
                >
                  Sign Up
                </button>
              </form>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-navy/12">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gold-deep mr-1">
              1-Click Showcase Logins (Presentation):
            </span>
            <button
              type="button"
              disabled={demoLoginBusy !== null}
              onClick={() => void handleDemoMemberLogin("student_2022")}
              className="px-3 py-1.5 rounded-lg border border-navy/25 bg-ivory text-xs font-semibold text-navy hover:bg-navy hover:text-ivory hover:border-gold transition-colors cursor-pointer disabled:opacity-60"
            >
              {demoLoginBusy === "student_2022" ? "Signing in..." : "Student Scholar (Batch 2022)"}
            </button>
            <button
              type="button"
              disabled={demoLoginBusy !== null}
              onClick={() => void handleDemoMemberLogin("student_2025")}
              className="px-3 py-1.5 rounded-lg border border-navy/25 bg-ivory text-xs font-semibold text-navy hover:bg-navy hover:text-ivory hover:border-gold transition-colors cursor-pointer disabled:opacity-60"
            >
              {demoLoginBusy === "student_2025" ? "Signing in..." : "Student Member (Batch 2025)"}
            </button>
            <button
              type="button"
              disabled={demoLoginBusy !== null}
              onClick={() => void handleDemoMemberLogin("final_year_founder")}
              className="px-3 py-1.5 rounded-lg border border-saffron/40 bg-ivory text-xs font-semibold text-navy hover:bg-navy hover:text-ivory hover:border-gold transition-colors cursor-pointer disabled:opacity-60"
            >
              {demoLoginBusy === "final_year_founder"
                ? "Signing in..."
                : "Final-Year Startup Founder (2026)"}
            </button>
            <button
              type="button"
              disabled={demoLoginBusy !== null}
              onClick={() => void handleDemoMemberLogin("alumni_mentor")}
              className="px-3 py-1.5 rounded-lg border border-navy/25 bg-ivory text-xs font-semibold text-navy hover:bg-navy hover:text-ivory hover:border-gold transition-colors cursor-pointer disabled:opacity-60"
            >
              {demoLoginBusy === "alumni_mentor" ? "Signing in..." : "Verified Alumni Mentor"}
            </button>
            <button
              type="button"
              disabled={demoLoginBusy !== null}
              onClick={() => void handleDemoMemberLogin("life_member")}
              className="px-3 py-1.5 rounded-lg border border-gold bg-ivory text-xs font-semibold text-navy hover:bg-navy hover:text-ivory transition-colors cursor-pointer disabled:opacity-60"
            >
              {demoLoginBusy === "life_member" ? "Signing in..." : "Life Member & Donor"}
            </button>
          </div>

          {panelMode === "student" &&
            activeMember &&
            activeMember.category !== "Student Member" &&
            studentDemoMember && (
              <div className="flex flex-wrap items-center justify-between gap-3 bg-ivory border border-gold/50 rounded-xl px-4 py-2.5 text-xs">
                <span className="text-navy/80">
                  You are currently viewing <strong>{activeMember.fullName}</strong> ({activeMember.category}) in
                  Student Panel mode.
                </span>
                <button
                  type="button"
                  onClick={() => setActiveMemberId(studentDemoMember.id)}
                  className="btn-navy px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                >
                  Switch to Student Record ({studentDemoMember.fullName})
                </button>
              </div>
            )}
        </div>
      </section>

      {/* Navigation Tabs */}
      <section className="no-print border-b border-navy/12 bg-ivory sticky top-20 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex overflow-x-auto gap-2 py-3">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? "bg-navy text-ivory border border-gold/60"
                      : "bg-ivory-soft text-navy/80 border border-navy/12 hover:border-gold hover:text-navy"
                  }`}
                >
                  <span className={isActive ? "text-gold" : "text-gold-deep"}>{tab.icon}</span>
                  <span>{tab.label}</span>
                  {typeof tab.badge === "number" && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        isActive ? "bg-gold text-navy" : "bg-navy/10 text-navy"
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Tab Content */}
      <section className="py-10 max-w-7xl mx-auto px-4 sm:px-6">
        {!isLoaded && (
          <div className="mb-6 card-ivory-elevated rounded-xl px-4 py-3 text-xs font-medium text-navy/75">
            Syncing latest association records from centralized CRM ledger...
          </div>
        )}

        {/* TAB 1: OVERVIEW, DIGITAL ID CARD & SELF-SERVICE PROFILE */}
        {activeTab === "overview" && activeMember && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Status-Gated Smart Digital Membership ID Card */}
            <div className="lg:col-span-5 space-y-4">
              {activeMember.status === "Approved" ? (
                <>
                  <div className="card-navy rounded-2xl p-6 sm:p-7 shadow-xl relative overflow-hidden">
                    <div className="flex items-start justify-between gap-3 pb-5 border-b border-ivory/15">
                      <div className="flex items-center gap-3">
                        <EcaLogo size={46} />
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.18em] text-gold font-bold">
                            ECA Meena Association
                          </p>
                          <h2 className="font-editorial text-lg font-bold text-ivory">
                            Smart Digital Member ID
                          </h2>
                        </div>
                      </div>
                      <span className="badge-gold-on-navy px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider">
                        {activeMember.status}
                      </span>
                    </div>

                    <div className="py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                      <div className="space-y-2">
                        <span className="inline-block px-2.5 py-0.5 rounded bg-gold text-navy text-[11px] font-bold uppercase tracking-wider">
                          {activeMember.category}
                        </span>
                        <h3 className="font-editorial text-2xl font-bold text-ivory leading-tight">
                          {activeMember.fullName}
                        </h3>
                        <p className="text-xs text-ivory/80 font-medium">
                          {activeMember.designation} · {activeMember.organization}
                        </p>
                        <p className="font-mono text-sm font-bold text-gold tracking-wider pt-1">
                          {activeMember.id}
                        </p>
                      </div>

                      <div className="flex flex-col items-center gap-1.5 shrink-0">
                        <QrCodeMatrix value={activeMember.id} size={104} inverted />
                        <span className="text-[10px] text-ivory/65 uppercase tracking-widest">Scan to Verify</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-5 border-t border-ivory/15 text-xs">
                      <div>
                        <p className="text-ivory/55 uppercase tracking-wider text-[10px]">Batch &amp; Dept</p>
                        <p className="text-ivory font-semibold mt-0.5">
                          {activeMember.admissionYear || "—"}–{activeMember.passingYear || activeMember.batchYear} ·{" "}
                          {activeMember.department}
                        </p>
                      </div>
                      <div>
                        <p className="text-ivory/55 uppercase tracking-wider text-[10px]">City / State</p>
                        <p className="text-ivory font-semibold mt-0.5">
                          {activeMember.city}, {activeMember.state}
                        </p>
                      </div>
                      <div>
                        <p className="text-ivory/55 uppercase tracking-wider text-[10px]">Degree &amp; Group</p>
                        <p className="text-ivory font-semibold mt-0.5">
                          {activeMember.degree} · {activeMember.professionGroup}
                        </p>
                      </div>
                      <div>
                        <p className="text-ivory/55 uppercase tracking-wider text-[10px]">Member Since</p>
                        <p className="text-ivory font-semibold mt-0.5">{activeMember.joinedDate}</p>
                      </div>
                    </div>
                  </div>

                  {/* Card Action Buttons */}
                  <div className="no-print grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Link
                      href={`/verify/${encodeURIComponent(activeMember.id)}`}
                      className="btn-gold px-4 py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Verify ID (/verify/{activeMember.id})
                    </Link>
                    <button
                      type="button"
                      onClick={() => setShowCertificateModal(true)}
                      className="btn-navy px-4 py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Award className="w-4 h-4 text-gold" />
                      View &amp; Print Certificate
                    </button>
                  </div>
                </>
              ) : (
                /* Status Gate Notice when status !== "Approved" */
                (() => {
                  const notice = getStatusNoticeCopy(activeMember.status);
                  return (
                    <div className="card-ivory-elevated rounded-2xl p-6 sm:p-7 border-2 border-gold space-y-5 shadow-md">
                      <div className="flex items-start justify-between gap-3 pb-4 border-b border-navy/15">
                        <div className="flex items-center gap-3">
                          <EcaLogo size={46} />
                          <div>
                            <p className="text-[10px] uppercase tracking-[0.18em] text-gold-deep font-bold">
                              Digital ID Status Gate
                            </p>
                            <h2 className="font-editorial text-lg font-bold text-navy">{notice.headline}</h2>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-navy text-gold text-[11px] font-bold uppercase tracking-wider">
                          {activeMember.status}
                        </span>
                      </div>

                      <div className="bg-ivory rounded-xl p-4 border border-navy/15 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-editorial text-xl font-bold text-navy">{activeMember.fullName}</h3>
                          <span className="font-mono text-xs font-bold text-gold-deep">{activeMember.id}</span>
                        </div>
                        <p className="text-xs text-navy/75">
                          {activeMember.category} · {activeMember.admissionYear || "—"}–
                          {activeMember.passingYear || activeMember.batchYear} · {activeMember.department}
                        </p>
                        <p className="text-xs text-navy/70">
                          {activeMember.city}, {activeMember.state}
                        </p>
                      </div>

                      <div className="bg-navy text-ivory rounded-xl p-4 border border-gold/50 space-y-2.5">
                        <div className="flex items-start gap-2.5">
                          <ShieldAlert className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                          <div className="space-y-1.5 text-xs leading-relaxed">
                            <p className="font-semibold text-ivory">{notice.explanation}</p>
                            <p className="text-ivory/80">{notice.nextStep}</p>
                          </div>
                        </div>
                        {activeMember.rejectionReason && (
                          <div className="mt-2 pt-2.5 border-t border-ivory/15 text-xs">
                            <span className="text-[10px] uppercase tracking-wider font-bold text-gold block">
                              Committee / Governance Reason
                            </span>
                            <p className="text-ivory font-medium mt-0.5">{activeMember.rejectionReason}</p>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setActiveTab("notifications")}
                          className="btn-navy px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <HelpCircle className="w-4 h-4 text-gold" />
                          Contact Support Desk
                        </button>
                        <Link
                          href={`/verify/${encodeURIComponent(activeMember.id)}`}
                          className="btn-outline-navy px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2"
                        >
                          <ShieldCheck className="w-4 h-4 text-gold-deep" />
                          Check Registry Status
                        </Link>
                      </div>
                    </div>
                  );
                })()
              )}
            </div>

            {/* Right Column: Quick KPIs + Self-Service Profile & Completion Meter */}
            <div className="lg:col-span-7 space-y-6">
              {/* Quick Summary KPI Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab("applications")}
                  className="card-ivory-elevated rounded-xl p-4 text-left hover:border-gold transition-colors cursor-pointer"
                >
                  <p className="text-[11px] uppercase tracking-wider font-bold text-navy/65">Scholarships</p>
                  <p className="font-editorial text-2xl font-bold text-navy mt-1">{memberScholarships.length}</p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("applications")}
                  className="card-ivory-elevated rounded-xl p-4 text-left hover:border-gold transition-colors cursor-pointer"
                >
                  <p className="text-[11px] uppercase tracking-wider font-bold text-navy/65">Welfare Cases</p>
                  <p className="font-editorial text-2xl font-bold text-navy mt-1">{memberWelfareRequests.length}</p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("mentorship")}
                  className="card-ivory-elevated rounded-xl p-4 text-left hover:border-gold transition-colors cursor-pointer"
                >
                  <p className="text-[11px] uppercase tracking-wider font-bold text-navy/65">Event Passes</p>
                  <p className="font-editorial text-2xl font-bold text-navy mt-1">{memberEventPasses.length}</p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("notifications")}
                  className="card-ivory-elevated rounded-xl p-4 text-left hover:border-gold transition-colors cursor-pointer"
                >
                  <p className="text-[11px] uppercase tracking-wider font-bold text-navy/65">Unread Alerts</p>
                  <p className="font-editorial text-2xl font-bold text-navy mt-1">{unreadNotificationsCount}</p>
                </button>
              </div>

              {/* Self-Service Profile Completion Meter & Verification Badges */}
              <div className="card-ivory rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 pb-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-gold-deep">
                      Self-Service CRM Profile
                    </span>
                    <h3 className="font-editorial text-xl font-bold text-navy">
                      Profile Completion &amp; Verification
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsEditingProfile((prev) => !prev)}
                    className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                      isEditingProfile ? "btn-outline-navy" : "btn-gold"
                    }`}
                  >
                    {isEditingProfile ? (
                      <>
                        <X className="w-3.5 h-3.5" />
                        Cancel Edit
                      </>
                    ) : (
                      <>
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit Profile
                      </>
                    )}
                  </button>
                </div>

                {/* Progress Bar + Verification Badges */}
                <div className="bg-ivory-soft rounded-xl p-4 border border-navy/12 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-navy">Profile Completion Meter</span>
                    <span className="font-mono text-sm font-bold text-gold-deep">
                      {activeMember.profileCompletion}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-navy/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gold transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.max(0, activeMember.profileCompletion))}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 ${
                        activeMember.mobileVerified
                          ? "bg-navy text-gold border border-gold/50"
                          : "bg-ivory text-navy/70 border border-navy/20"
                      }`}
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {activeMember.mobileVerified ? "Mobile Verified" : "Mobile Unverified"}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 ${
                        activeMember.emailVerified
                          ? "bg-navy text-gold border border-gold/50"
                          : "bg-ivory text-navy/70 border border-navy/20"
                      }`}
                    >
                      <Mail className="w-3.5 h-3.5" />
                      {activeMember.emailVerified ? "Email Verified" : "Email Unverified"}
                    </span>
                    {activeMember.isMentor && (
                      <span className="badge-gold px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-gold-deep" />
                        Verified Mentor
                      </span>
                    )}
                    {activeMember.isBloodDonor && (
                      <span className="badge-gold px-3 py-1 rounded-full text-xs font-semibold">
                        Blood Donor ({activeMember.bloodGroup || "Registered"})
                      </span>
                    )}
                    <span className="px-3 py-1 rounded-full border border-navy/20 bg-ivory text-xs font-semibold text-navy/80 inline-flex items-center gap-1">
                      <Lock className="w-3 h-3 text-gold-deep" />
                      {activeMember.privacyPublicDirectory ? "Public Directory Listed" : "Private Profile"}
                    </span>
                  </div>
                </div>

                {/* Inline Edit Profile Form OR Read-only Profile View */}
                {isEditingProfile ? (
                  <form onSubmit={handleSaveProfile} className="space-y-4 pt-2 border-t border-navy/10">
                    {needsEditAuth && (
                      <div className="bg-navy text-ivory rounded-xl p-3.5 border border-gold/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="text-xs">
                          <p className="font-bold text-gold uppercase tracking-wider text-[10px]">
                            Quick Profile Ownership Verification
                          </p>
                          <p className="text-ivory/85 mt-0.5">
                            Confirm OTP (<code className="font-mono font-bold text-gold">2026</code>) when saving to unlock and update {activeMember.fullName}&rsquo;s details.
                          </p>
                        </div>
                        <input
                          type="text"
                          value={inlineEditOtp}
                          onChange={(e) => setInlineEditOtp(e.target.value)}
                          placeholder="OTP: 2026"
                          aria-label="Profile verification OTP"
                          className="w-28 bg-navy-deep border border-gold/60 rounded-lg px-3 py-1.5 text-xs font-mono font-bold text-gold focus:outline-none"
                        />
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          value={editForm.fullName}
                          onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Contact Mobile
                        </label>
                        <input
                          type="text"
                          value={editForm.phone}
                          onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                          placeholder="+91 98XXXXXXXX"
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={editForm.email}
                          onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                          placeholder="name@example.com"
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Branch / Department *
                        </label>
                        <input
                          type="text"
                          required
                          value={editForm.department}
                          onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Batch / Passing Year *
                        </label>
                        <input
                          type="text"
                          required
                          value={editForm.passingYear}
                          onChange={(e) => setEditForm({ ...editForm, passingYear: e.target.value })}
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Academic Aggregate (%)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.1"
                          value={editForm.academicPercentage}
                          onChange={(e) => setEditForm({ ...editForm, academicPercentage: e.target.value })}
                          placeholder="e.g., 78.5"
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Annual Family Income (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editForm.familyIncomeInr}
                          onChange={(e) => setEditForm({ ...editForm, familyIncomeInr: e.target.value })}
                          placeholder="e.g., 250000"
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Profession Group
                        </label>
                        <select
                          value={editForm.professionGroup}
                          onChange={(e) =>
                            setEditForm({ ...editForm, professionGroup: e.target.value as MemberProfessionGroup })
                          }
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        >
                          <option value="Engineer">Engineer</option>
                          <option value="Government Officer">Government Officer</option>
                          <option value="Entrepreneur">Entrepreneur</option>
                          <option value="Teacher / Professor">Teacher / Professor</option>
                          <option value="Doctor">Doctor</option>
                          <option value="Corporate Professional">Corporate Professional</option>
                          <option value="Student">Student</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Occupation *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          value={editForm.occupation}
                          onChange={(e) => setEditForm({ ...editForm, occupation: e.target.value })}
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Organization *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={1}
                          value={editForm.organization}
                          onChange={(e) => setEditForm({ ...editForm, organization: e.target.value })}
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Designation *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={1}
                          value={editForm.designation}
                          onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          LinkedIn URL
                        </label>
                        <input
                          type="text"
                          value={editForm.linkedinUrl}
                          onChange={(e) => setEditForm({ ...editForm, linkedinUrl: e.target.value })}
                          placeholder="https://linkedin.com/in/..."
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Full Address
                        </label>
                        <input
                          type="text"
                          value={editForm.address}
                          onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                          placeholder="Village / Colony, Tehsil, District..."
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          City *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={1}
                          value={editForm.city}
                          onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          State *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={1}
                          value={editForm.state}
                          onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <label className="flex items-center gap-2 text-xs font-semibold text-navy bg-ivory-soft p-2.5 rounded-lg border border-navy/12 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editForm.isMentor}
                          onChange={(e) => setEditForm({ ...editForm, isMentor: e.target.checked })}
                          className="accent-navy"
                        />
                        <span>Available as Mentor</span>
                      </label>
                      <label className="flex items-center gap-2 text-xs font-semibold text-navy bg-ivory-soft p-2.5 rounded-lg border border-navy/12 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editForm.isBloodDonor}
                          onChange={(e) => setEditForm({ ...editForm, isBloodDonor: e.target.checked })}
                          className="accent-navy"
                        />
                        <span>Blood Donor Volunteer</span>
                      </label>
                      <input
                        type="text"
                        value={editForm.bloodGroup}
                        onChange={(e) => setEditForm({ ...editForm, bloodGroup: e.target.value })}
                        placeholder="Blood Group (e.g. O+)"
                        className="bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-xs text-navy focus:outline-none focus:border-gold"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                        Skills (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={editForm.skillsText}
                        onChange={(e) => setEditForm({ ...editForm, skillsText: e.target.value })}
                        placeholder="Distributed Systems, Mentorship, Cloud"
                        className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                        Bio
                      </label>
                      <textarea
                        rows={3}
                        value={editForm.bio}
                        onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                        className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      />
                    </div>

                    <label className="flex items-center gap-2.5 text-xs font-semibold text-navy cursor-pointer bg-ivory-soft p-3 rounded-lg border border-navy/12">
                      <input
                        type="checkbox"
                        checked={editForm.privacyPublicDirectory}
                        onChange={(e) =>
                          setEditForm({ ...editForm, privacyPublicDirectory: e.target.checked })
                        }
                        className="accent-navy"
                      />
                      <span>
                        Show my name, batch, and role in the Public Alumni Directory (phone/email remain private)
                      </span>
                    </label>

                    <div className="flex items-center justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingProfile(false)}
                        className="btn-outline-navy px-4 py-2 rounded-lg text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSavingProfile}
                        className="btn-gold px-5 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {isSavingProfile ? "Saving..." : "Save Profile Changes"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="bg-ivory-soft rounded-xl p-3.5 border border-navy/10 space-y-1">
                        <p className="text-navy/55 uppercase font-bold text-[10px]">Academic Record</p>
                        <p className="font-semibold text-navy">{activeMember.college}</p>
                        <p className="text-navy/80">
                          {activeMember.degree} ({activeMember.department}) · {activeMember.admissionYear || "—"}–
                          {activeMember.passingYear || activeMember.batchYear}
                        </p>
                      </div>
                      <div className="bg-ivory-soft rounded-xl p-3.5 border border-navy/10 space-y-1">
                        <p className="text-navy/55 uppercase font-bold text-[10px]">Professional Role</p>
                        <p className="font-semibold text-navy">{activeMember.designation}</p>
                        <p className="text-navy/80">
                          {activeMember.occupation} · {activeMember.organization}
                        </p>
                      </div>
                    </div>

                    <p className="text-sm text-navy/80 leading-relaxed">
                      {activeMember.bio || "Registered member of the ECA Meena Educational & Welfare Association."}
                    </p>

                    {activeMember.linkedinUrl && (
                      <div className="text-xs">
                        <a
                          href={activeMember.linkedinUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 font-semibold text-navy underline underline-offset-4 hover:text-gold-deep"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-gold-deep" />
                          {activeMember.linkedinUrl}
                        </a>
                      </div>
                    )}

                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-navy/60 mb-2">
                        Core Skills &amp; Contribution Areas
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {activeMember.skills.length > 0 ? (
                          activeMember.skills.map((skill) => (
                            <span
                              key={skill}
                              className="px-3 py-1 rounded-lg bg-ivory-soft border border-navy/15 text-xs font-medium text-navy"
                            >
                              {skill}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-navy/60">No skills listed yet. Click Edit Profile to add.</span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-navy/10 text-xs">
                      <div className="bg-ivory-soft rounded-xl p-3.5 border border-navy/10">
                        <p className="text-navy/55 uppercase font-bold text-[10px]">Private Contact (Member Only)</p>
                        <p className="font-semibold text-navy mt-1">{activeMember.email}</p>
                        <p className="text-navy/75 mt-0.5">{activeMember.phone}</p>
                      </div>
                      <div className="bg-ivory-soft rounded-xl p-3.5 border border-navy/10">
                        <p className="text-navy/55 uppercase font-bold text-[10px]">Quick Portal Actions</p>
                        <div className="flex flex-wrap gap-2 mt-2">
                          <Link
                            href="/education"
                            className="text-navy font-semibold underline underline-offset-4 hover:text-gold-deep"
                          >
                            Apply Scholarship
                          </Link>
                          <span className="text-navy/30">·</span>
                          <Link
                            href="/welfare"
                            className="text-navy font-semibold underline underline-offset-4 hover:text-gold-deep"
                          >
                            Request Aid
                          </Link>
                          <span className="text-navy/30">·</span>
                          <Link
                            href="/donate"
                            className="text-navy font-semibold underline underline-offset-4 hover:text-gold-deep"
                          >
                            Donate
                          </Link>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: STUDENT PANEL — SCHOLARSHIPS & WELFARE REQUESTS TRACKER */}
        {activeTab === "applications" && activeMember && (
          <div className="space-y-10">
            {/* Student Panel Quick Summary Bar */}
            <div className="card-navy rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold">
                  Panel 04 · Student Tracker &amp; Quick Access
                </span>
                <h2 className="font-editorial text-2xl font-bold text-ivory mt-1">
                  {activeMember.fullName} — Academic Aid &amp; Engagement Hub
                </h2>
                <p className="text-xs text-ivory/75 mt-1">
                  Track committee review stages or jump directly to Mentorship Bookings ({memberMentorships.length}),
                  Event QR Passes ({memberEventPasses.length}), and Donation Receipts ({memberDonations.length}).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link href="/education" className="btn-gold px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  Education Hub
                </Link>
                <Link
                  href="/welfare"
                  className="btn-outline-ivory px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5"
                >
                  <HeartHandshake className="w-3.5 h-3.5 text-gold" />
                  Welfare Desk
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveTab("mentorship")}
                  className="btn-outline-ivory px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CalendarCheck className="w-3.5 h-3.5 text-gold" />
                  Mentorship, Passes &amp; Receipts
                </button>
              </div>
            </div>

            {/* Personalized Eligible Schemes Based on Student Profile */}
            <div className="card-ivory-elevated rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.15em] text-gold-deep">
                    Personalized Scheme Eligibility
                  </span>
                  <h2 className="font-editorial text-xl sm:text-2xl font-bold text-navy mt-0.5">
                    Scholarships &amp; Schemes You Are Eligible For
                  </h2>
                  <p className="text-xs text-navy/70 mt-0.5">
                    Matched against {activeMember.fullName}&rsquo;s profile
                    {typeof activeMember.academicPercentage === "number"
                      ? ` (${activeMember.academicPercentage}% score`
                      : " (add Academic % & Family Income in your profile for exact filtering"}
                    {typeof activeMember.familyIncomeInr === "number"
                      ? ` · ₹${activeMember.familyIncomeInr.toLocaleString("en-IN")} family income)`
                      : typeof activeMember.academicPercentage === "number"
                      ? ")"
                      : ")"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("overview");
                    setIsEditingProfile(true);
                  }}
                  className="btn-outline-navy px-3.5 py-2 rounded-lg text-xs cursor-pointer"
                >
                  Update Academic % &amp; Income
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {db.scholarships.map((sch) => {
                  const pct = activeMember.academicPercentage;
                  const inc = activeMember.familyIncomeInr;
                  const pctOk = typeof pct !== "number" || pct >= sch.minPercentage;
                  const incOk = typeof inc !== "number" || inc <= sch.maxFamilyIncomeInr;
                  const girlsMatch =
                    sch.category !== "Girls Empowerment" ||
                    (activeMember.gender || "").toLowerCase() !== "male";
                  const isEligible = pctOk && incOk && girlsMatch;
                  const alreadyApplied = memberScholarships.some((a) => a.scholarshipId === sch.id);

                  return (
                    <div key={sch.id} className="card-ivory rounded-xl p-4 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="px-2 py-0.5 rounded-full badge-gold text-[10px] font-bold">
                            {sch.category}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              alreadyApplied
                                ? "bg-navy text-gold"
                                : isEligible
                                ? "bg-laurel text-white"
                                : "bg-ivory-soft text-navy/60 border border-navy/15"
                            }`}
                          >
                            {alreadyApplied ? "Applied" : isEligible ? "Eligible" : "Criteria Mismatch"}
                          </span>
                        </div>
                        <h3 className="font-editorial text-base font-bold text-navy">{sch.title}</h3>
                        <p className="text-xs text-navy/70 mt-1">
                          Grant: <strong>₹{sch.amountInr.toLocaleString("en-IN")}</strong> · Min {sch.minPercentage}% ·
                          Max Income ₹{(sch.maxFamilyIncomeInr / 100000).toFixed(1)}L
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-navy/10 text-xs">
                        <span className="text-navy/60">Deadline: {sch.deadline}</span>
                        <Link
                          href="/education#scholarships-grid"
                          className="font-bold text-navy hover:text-gold-deep underline underline-offset-4"
                        >
                          {alreadyApplied ? "Track Above" : "Apply Now →"}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Scholarship Applications */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.15em] text-gold-deep">
                    Education Wing Tracking
                  </span>
                  <h2 className="font-editorial text-2xl font-bold text-navy mt-1">
                    Scholarship Applications ({memberScholarships.length})
                  </h2>
                </div>
                <Link href="/education" className="btn-navy px-4 py-2 rounded-lg text-xs inline-flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-gold" />
                  Apply for Scholarship
                </Link>
              </div>

              {memberScholarships.length === 0 ? (
                <div className="card-ivory-elevated rounded-2xl p-8 text-center">
                  <p className="font-editorial text-lg font-bold text-navy">
                    No scholarship applications found for {activeMember.fullName}
                  </p>
                  <p className="text-sm text-navy/70 mt-1">
                    Use the Smart Eligibility Finder in the{" "}
                    <Link href="/education" className="font-semibold underline text-navy">
                      Education Hub
                    </Link>{" "}
                    to submit a new application.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {memberScholarships.map((app) => {
                    const isRejected = app.status === "Rejected";
                    const currentIdx = SCHOLARSHIP_PIPELINE.indexOf(app.status);
                    return (
                      <div key={app.id} className="card-ivory rounded-2xl p-6 space-y-5">
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-navy/10 pb-4">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                              <span className="font-mono text-xs font-bold text-navy/70">{app.id}</span>
                              <span className="badge-gold px-2.5 py-0.5 rounded-full text-xs font-bold">
                                {app.status}
                              </span>
                              {app.reviewedBy && (
                                <span className="text-xs text-navy/65">Reviewed by: {app.reviewedBy}</span>
                              )}
                            </div>
                            <h3 className="font-editorial text-xl font-bold text-navy">{app.scholarshipTitle}</h3>
                            <p className="text-xs text-navy/70 mt-1">
                              Batch: {app.batchOrYear} · Academic Score: {app.percentage}% · Submitted: {app.submittedAt}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <Link
                              href={`/verify/${encodeURIComponent(app.receiptCode)}`}
                              className="btn-outline-navy px-3 py-2 rounded-lg text-xs inline-flex items-center gap-1.5"
                            >
                              <ShieldCheck className="w-3.5 h-3.5 text-gold-deep" />
                              Verify {app.receiptCode}
                            </Link>
                            <button
                              type="button"
                              onClick={() =>
                                handleDownloadReceipt(
                                  "SCHOLARSHIP APPLICATION RECEIPT",
                                  [
                                    `Application ID: ${app.id}`,
                                    `Receipt Code: ${app.receiptCode}`,
                                    `Applicant: ${app.studentName} (${app.memberId})`,
                                    `Program: ${app.scholarshipTitle}`,
                                    `Status: ${app.status}`,
                                    `Submitted Date: ${app.submittedAt}`,
                                  ],
                                  `${app.receiptCode}.txt`
                                )
                              }
                              className="btn-gold px-3 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download Receipt
                            </button>
                          </div>
                        </div>

                        {isRejected ? (
                          <div className="bg-navy text-ivory rounded-xl p-4 border border-gold/40 text-xs flex items-center gap-3">
                            <Clock className="w-4 h-4 text-gold shrink-0" />
                            <span>
                              Application status is currently marked <strong>Rejected</strong>. Contact the Education
                              Committee desk for re-evaluation guidelines.
                            </span>
                          </div>
                        ) : (
                          <div>
                            <p className="text-[11px] uppercase tracking-wider font-bold text-navy/60 mb-3">
                              Verification &amp; Disbursement Pipeline
                            </p>
                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                              {SCHOLARSHIP_PIPELINE.map((step, idx) => {
                                const completed = idx <= currentIdx;
                                const current = idx === currentIdx;
                                return (
                                  <div
                                    key={step}
                                    className={`rounded-xl p-3 border text-xs transition-colors ${
                                      current
                                        ? "bg-navy text-ivory border-gold"
                                        : completed
                                        ? "bg-gold/15 text-navy border-gold/50"
                                        : "bg-ivory-soft text-navy/45 border-navy/10"
                                    }`}
                                  >
                                    <div className="flex items-center justify-between mb-1">
                                      <span className="font-mono text-[10px] font-bold">0{idx + 1}</span>
                                      {completed && (
                                        <CheckCircle2
                                          className={`w-3.5 h-3.5 ${current ? "text-gold" : "text-gold-deep"}`}
                                        />
                                      )}
                                    </div>
                                    <p className="font-semibold leading-snug">{step}</p>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 text-xs text-navy/70">
                          <span className="font-semibold text-navy">Uploaded Documents:</span>
                          {app.documentsUploaded.map((doc) => (
                            <span
                              key={doc}
                              className="px-2.5 py-0.5 rounded bg-ivory-soft border border-navy/15 font-mono text-[11px]"
                            >
                              {doc}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Welfare Requests */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.15em] text-gold-deep">
                    Confidential Student Aid Desk
                  </span>
                  <h2 className="font-editorial text-2xl font-bold text-navy mt-1">
                    Welfare &amp; Emergency Requests ({memberWelfareRequests.length})
                  </h2>
                </div>
                <Link href="/welfare" className="btn-outline-navy px-4 py-2 rounded-lg text-xs inline-flex items-center gap-2">
                  <HeartHandshake className="w-4 h-4 text-gold-deep" />
                  Submit New Welfare Request
                </Link>
              </div>

              {memberWelfareRequests.length === 0 ? (
                <div className="card-ivory-elevated rounded-2xl p-8 text-center">
                  <p className="font-editorial text-lg font-bold text-navy">
                    No active welfare assistance requests for {activeMember.fullName}
                  </p>
                  <p className="text-sm text-navy/70 mt-1">
                    Exam fee, hostel, laptop, and confidential emergency educational aid requests submitted via{" "}
                    <Link href="/welfare" className="font-semibold underline text-navy">
                      Welfare Desk
                    </Link>{" "}
                    appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {memberWelfareRequests.map((req) => {
                    const currentIdx = WELFARE_PIPELINE.indexOf(req.status);
                    return (
                      <div key={req.id} className="card-ivory rounded-2xl p-6 space-y-5">
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-navy/10 pb-4">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                              <span className="font-mono text-xs font-bold text-navy/70">{req.id}</span>
                              <span className="badge-gold px-2.5 py-0.5 rounded-full text-xs font-bold">
                                {req.status}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full bg-navy text-gold text-[11px] font-semibold">
                                {req.urgency}
                              </span>
                              {req.privateConfidential && (
                                <span className="inline-flex items-center gap-1 text-[11px] text-navy/70 font-medium">
                                  <Lock className="w-3 h-3 text-gold-deep" />
                                  Confidential Case
                                </span>
                              )}
                            </div>
                            <h3 className="font-editorial text-xl font-bold text-navy">
                              {req.category} — ₹{req.amountRequestedInr.toLocaleString("en-IN")}
                            </h3>
                            <p className="text-xs text-navy/70 mt-1">
                              Assigned Desk: {req.assignedMember} · Submitted: {req.submittedAt}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handleDownloadReceipt(
                                "WELFARE ASSISTANCE CASE SLIP",
                                [
                                  `Case ID: ${req.id}`,
                                  `Applicant: ${req.studentName} (${req.memberId})`,
                                  `Category: ${req.category}`,
                                  `Requested Amount: INR ${req.amountRequestedInr.toLocaleString("en-IN")}`,
                                  `Urgency: ${req.urgency}`,
                                  `Assigned Officer: ${req.assignedMember}`,
                                  `Current Status: ${req.status}`,
                                ],
                                `${req.id}-acknowledgement.txt`
                              )
                            }
                            className="btn-outline-navy px-3 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5 text-gold-deep" />
                            Download Case Slip
                          </button>
                        </div>

                        <p className="text-sm text-navy/80">{req.summary}</p>

                        <div>
                          <p className="text-[11px] uppercase tracking-wider font-bold text-navy/60 mb-3">
                            Welfare Resolution Pipeline
                          </p>
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                            {WELFARE_PIPELINE.map((step, idx) => {
                              const completed = idx <= currentIdx;
                              const current = idx === currentIdx;
                              return (
                                <div
                                  key={step}
                                  className={`rounded-xl p-3 border text-xs ${
                                    current
                                      ? "bg-navy text-ivory border-gold"
                                      : completed
                                      ? "bg-gold/15 text-navy border-gold/50"
                                      : "bg-ivory-soft text-navy/45 border-navy/10"
                                  }`}
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="font-mono text-[10px] font-bold">0{idx + 1}</span>
                                    {completed && (
                                      <CheckCircle2
                                        className={`w-3.5 h-3.5 ${current ? "text-gold" : "text-gold-deep"}`}
                                      />
                                    )}
                                  </div>
                                  <p className="font-semibold leading-snug">{step}</p>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: MENTORSHIP BOOKINGS, EVENT QR PASSES & DONATION RECEIPTS */}
        {activeTab === "mentorship" && activeMember && (
          <div className="space-y-10">
            {/* QR Event Passes */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.15em] text-gold-deep">
                    QR Check-in Passes
                  </span>
                  <h2 className="font-editorial text-2xl font-bold text-navy mt-1">
                    Registered Event QR Passes ({memberEventPasses.length})
                  </h2>
                </div>
                <Link href="/opportunities" className="btn-navy px-4 py-2 rounded-lg text-xs inline-flex items-center gap-2">
                  <CalendarCheck className="w-4 h-4 text-gold" />
                  Explore Upcoming Events
                </Link>
              </div>

              {memberEventPasses.length === 0 ? (
                <div className="card-ivory-elevated rounded-2xl p-6 text-sm text-navy/75">
                  No event passes registered yet for {activeMember.fullName}. Register for seminars and annual meets in{" "}
                  <Link href="/opportunities" className="font-semibold underline text-navy">
                    Careers &amp; Events
                  </Link>
                  .
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {memberEventPasses.map((pass) => (
                    <div
                      key={pass.id}
                      className="card-ivory rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 border-l-4 border-l-gold"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="badge-gold px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                            {pass.checkedIn ? "Checked In" : "Confirmed Pass"}
                          </span>
                          <span className="font-mono text-xs font-bold text-navy/75">{pass.passCode}</span>
                        </div>
                        <h3 className="font-editorial text-lg font-bold text-navy">{pass.eventTitle}</h3>
                        <p className="text-xs text-navy/70">
                          Attendee: {pass.attendeeName} · Registered: {pass.registeredAt}
                        </p>
                        <div className="pt-2">
                          <Link
                            href={`/verify/${encodeURIComponent(pass.passCode)}`}
                            className="text-xs font-semibold text-navy underline underline-offset-4 hover:text-gold-deep"
                          >
                            Verify Pass QR →
                          </Link>
                        </div>
                      </div>
                      <QrCodeMatrix value={pass.passCode} size={86} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Mentorship Bookings */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.15em] text-gold-deep">
                    1-on-1 Alumni Guidance
                  </span>
                  <h2 className="font-editorial text-2xl font-bold text-navy mt-1">
                    Mentorship Bookings ({memberMentorships.length})
                  </h2>
                </div>
                <Link href="/community#mentorship" className="btn-outline-navy px-4 py-2 rounded-lg text-xs">
                  Book a Mentor Session
                </Link>
              </div>

              {memberMentorships.length === 0 ? (
                <div className="card-ivory-elevated rounded-2xl p-6 text-sm text-navy/75">
                  No mentorship bookings scheduled under {activeMember.fullName}.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {memberMentorships.map((mb) => (
                    <div key={mb.id} className="card-ivory rounded-xl p-5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs text-navy/65">{mb.id}</span>
                        <span className="badge-gold px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                          {mb.status}
                        </span>
                      </div>
                      <h3 className="font-editorial text-lg font-bold text-navy">{mb.topic}</h3>
                      <p className="text-xs text-navy/75">
                        Mentor: <strong>{mb.mentorName}</strong> · Student: <strong>{mb.studentName}</strong>
                      </p>
                      <p className="text-xs text-gold-deep font-semibold">
                        Slot: {mb.preferredSlot} · Booked on {mb.createdAt}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Personal Donation Receipts */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.15em] text-gold-deep">
                    Contribution Ledger
                  </span>
                  <h2 className="font-editorial text-2xl font-bold text-navy mt-1">
                    Donation Receipts ({memberDonations.length})
                  </h2>
                </div>
                <Link href="/donate" className="btn-gold px-4 py-2 rounded-lg text-xs inline-flex items-center gap-2">
                  <Receipt className="w-4 h-4" />
                  Contribute to Welfare Fund
                </Link>
              </div>

              {memberDonations.length === 0 ? (
                <div className="card-ivory-elevated rounded-2xl p-6 text-sm text-navy/75">
                  No named donations recorded for {activeMember.fullName}. Every contribution generates an instant
                  verifiable receipt.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {memberDonations.map((don) => (
                    <div key={don.id} className="card-ivory rounded-xl p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-navy">{don.receiptNo}</span>
                        <span className="badge-gold px-2.5 py-0.5 rounded-full text-xs font-bold">
                          ₹{don.amountInr.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-editorial text-lg font-bold text-navy">{don.fund}</h3>
                        <p className="text-xs text-navy/70 mt-0.5">
                          {don.purposeNote} · {don.paymentMode} · {don.date}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <Link
                          href={`/verify/${encodeURIComponent(don.id)}`}
                          className="text-xs font-semibold text-navy underline underline-offset-4 hover:text-gold-deep"
                        >
                          Public Verification ({don.id})
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            handleDownloadReceipt(
                              "CONTRIBUTION RECEIPT",
                              [
                                `Receipt No: ${don.receiptNo}`,
                                `Record ID: ${don.id}`,
                                `Donor: ${don.donorName}`,
                                `Fund: ${don.fund}`,
                                `Amount: INR ${don.amountInr.toLocaleString("en-IN")}`,
                                `Mode: ${don.paymentMode}`,
                                `Date: ${don.date}`,
                                `Purpose: ${don.purposeNote}`,
                              ],
                              `${don.id}-receipt.txt`
                            )
                          }
                          className="text-xs font-semibold text-gold-deep hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download Receipt
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: NOTIFICATIONS & SUPPORT DESK */}
        {activeTab === "notifications" && activeMember && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Member Notifications */}
            <div className="lg:col-span-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.15em] text-gold-deep">
                    Automated Member Inbox
                  </span>
                  <h2 className="font-editorial text-2xl font-bold text-navy mt-1">
                    Notifications ({memberNotifications.length})
                  </h2>
                </div>
                {unreadNotificationsCount > 0 && (
                  <span className="badge-gold px-3 py-1 rounded-full text-xs font-bold">
                    {unreadNotificationsCount} Unread
                  </span>
                )}
              </div>

              {memberNotifications.length === 0 ? (
                <div className="card-ivory-elevated rounded-2xl p-8 text-center">
                  <Bell className="w-8 h-8 text-gold-deep mx-auto mb-2" />
                  <p className="font-editorial text-lg font-bold text-navy">
                    No notifications yet for {activeMember.fullName}
                  </p>
                  <p className="text-xs text-navy/70 mt-1">
                    Registration confirmations, approval updates, and committee alerts appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {memberNotifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`rounded-xl p-5 border transition-colors ${
                        notif.read
                          ? "bg-ivory border-navy/12"
                          : "bg-ivory-soft border-gold shadow-sm"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-navy text-gold text-[10px] font-bold uppercase tracking-wider">
                            {notif.channel}
                          </span>
                          <span className="text-[11px] font-mono text-navy/60">{notif.createdAt}</span>
                        </div>
                        {notif.read ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy/60">
                            <Check className="w-3.5 h-3.5 text-gold-deep" />
                            Read
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleMarkNotificationRead(notif.id)}
                            className="btn-gold px-3 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Mark Read
                          </button>
                        )}
                      </div>
                      <h3 className="font-editorial text-base font-bold text-navy">{notif.title}</h3>
                      <p className="text-xs sm:text-sm text-navy/80 mt-1 leading-relaxed">{notif.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Support / Complaint Desk */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-gold-deep">
                  Member Helpdesk &amp; Grievances
                </span>
                <h2 className="font-editorial text-2xl font-bold text-navy mt-1">
                  Support &amp; Complaint Desk ({memberComplaints.length})
                </h2>
              </div>

              {/* Submit Ticket Form */}
              <form onSubmit={handleSubmitTicket} className="card-ivory rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 border-b border-navy/10 pb-3">
                  <MessageSquarePlus className="w-4 h-4 text-gold-deep" />
                  <h3 className="font-editorial text-lg font-bold text-navy">Submit a New Support Ticket</h3>
                </div>

                {ticketError && (
                  <div className="bg-navy text-ivory border border-gold rounded-lg p-3 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-gold shrink-0" />
                    <span>{ticketError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                      Subject *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={ticketForm.subject}
                      onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                      placeholder="e.g., Update marksheet or ID verification query"
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                      Category *
                    </label>
                    <select
                      value={ticketForm.category}
                      onChange={(e) =>
                        setTicketForm({ ...ticketForm, category: e.target.value as ComplaintRecord["category"] })
                      }
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                    >
                      {COMPLAINT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                    Description *
                  </label>
                  <textarea
                    rows={3}
                    required
                    minLength={8}
                    value={ticketForm.description}
                    onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
                    placeholder="Describe your issue or request clearly for the committee helpdesk..."
                    className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] text-navy/65">
                    Submitted under <strong>{activeMember.id}</strong>
                  </span>
                  <button
                    type="submit"
                    disabled={isSubmittingTicket}
                    className="btn-navy px-4 py-2.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5 text-gold" />
                    {isSubmittingTicket ? "Submitting..." : "Submit Support Ticket"}
                  </button>
                </div>
              </form>

              {/* Member's Existing Tickets */}
              {memberComplaints.length === 0 ? (
                <div className="card-ivory-elevated rounded-2xl p-6 text-xs sm:text-sm text-navy/75">
                  No support or complaint tickets submitted yet for {activeMember.fullName}.
                </div>
              ) : (
                <div className="space-y-3">
                  {memberComplaints.map((comp) => (
                    <div key={comp.id} className="card-ivory rounded-xl p-5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-navy/70">{comp.id}</span>
                          <span className="px-2.5 py-0.5 rounded-full bg-ivory-soft border border-navy/15 text-[11px] font-semibold text-navy">
                            {comp.category}
                          </span>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            comp.status === "Resolved"
                              ? "bg-navy text-gold border border-gold/50"
                              : "badge-gold"
                          }`}
                        >
                          {comp.status}
                        </span>
                      </div>
                      <h4 className="font-editorial text-base font-bold text-navy">{comp.subject}</h4>
                      <p className="text-xs text-navy/80 leading-relaxed">{comp.description}</p>
                      {comp.resolutionNote && (
                        <div className="bg-ivory-soft border border-gold/50 rounded-lg p-3 text-xs text-navy">
                          <strong className="text-gold-deep">Committee Resolution:</strong> {comp.resolutionNote}
                        </div>
                      )}
                      <p className="text-[11px] text-navy/55">Created: {comp.createdAt}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: FULL ALUMNI & MEMBER REGISTRATION FORM */}
        {activeTab === "register" && (
          <div className="max-w-4xl mx-auto">
            <div className="card-ivory rounded-2xl p-6 sm:p-8 shadow-sm">
              <div className="border-b border-navy/12 pb-5 mb-6">
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
                  Centralized Association CRM Enrollment
                </span>
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-navy mt-1">
                  Register as Alumni / Member
                </h2>
                <p className="text-sm text-navy/75 mt-1.5">
                  Add yourself to the GT ECA Meena Educational &amp; Welfare Association directory. Your profile is
                  activated immediately so you can view your Digital ID and edit or update your details anytime.
                </p>
              </div>

              {regError && (
                <div className="mb-6 bg-navy text-ivory border-2 border-gold rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm">
                  <AlertCircle className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-gold">Registration Error</p>
                    <p className="text-ivory/90 mt-0.5">{regError}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-6">
                {/* Personal Identity */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-1">
                    <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={regForm.fullName}
                      onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                      placeholder="e.g., Er. Kavita Meena"
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                      Gender
                    </label>
                    <select
                      value={regForm.gender}
                      onChange={(e) => setRegForm({ ...regForm, gender: e.target.value })}
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                    >
                      {GENDERS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={regForm.dateOfBirth}
                      onChange={(e) => setRegForm({ ...regForm, dateOfBirth: e.target.value })}
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>

                {/* Verified Contact Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-ivory-soft rounded-xl p-4 border border-navy/12 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-navy/75">
                        Phone / WhatsApp
                      </label>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          regForm.mobileVerified ? "bg-navy text-gold" : "bg-ivory border border-navy/20 text-navy/70"
                        }`}
                      >
                        {regForm.mobileVerified ? "Mobile Verified" : "Unverified"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={regForm.phone}
                        onChange={(e) =>
                          setRegForm({ ...regForm, phone: e.target.value, mobileVerified: false })
                        }
                        placeholder="+91 98290 00000"
                        className="flex-1 bg-ivory border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyRegMobileOtp}
                        className="btn-navy px-3 py-2 rounded-lg text-xs shrink-0 cursor-pointer"
                      >
                        Verify Mobile OTP
                      </button>
                    </div>
                  </div>

                  <div className="bg-ivory-soft rounded-xl p-4 border border-navy/12 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-navy/75">
                        Email Address
                      </label>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          regForm.emailVerified ? "bg-navy text-gold" : "bg-ivory border border-navy/20 text-navy/70"
                        }`}
                      >
                        {regForm.emailVerified ? "Email Verified" : "Unverified"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="email"
                        value={regForm.email}
                        onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                        placeholder="member@ecameena.org (optional if phone entered)"
                        className="flex-1 bg-ivory border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setRegForm((prev) => ({ ...prev, emailVerified: !prev.emailVerified }))
                        }
                        className={`px-3 py-2 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                          regForm.emailVerified ? "btn-gold" : "btn-outline-navy"
                        }`}
                      >
                        {regForm.emailVerified ? "Verified ✓" : "Verify Email"}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Account Password & Academic Eligibility */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                      Create Account Password *
                    </label>
                    <input
                      type="password"
                      minLength={6}
                      value={regForm.password}
                      onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                      placeholder="Min 6 characters for login"
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                      Academic Aggregate (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step="0.1"
                      value={regForm.academicPercentage}
                      onChange={(e) => setRegForm({ ...regForm, academicPercentage: e.target.value })}
                      placeholder="e.g., 78.5 (for scholarships)"
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                      Annual Family Income (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={regForm.familyIncomeInr}
                      onChange={(e) => setRegForm({ ...regForm, familyIncomeInr: e.target.value })}
                      placeholder="e.g., 250000"
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>

                {/* Academic Credentials */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="lg:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                      College *
                    </label>
                    <input
                      type="text"
                      required
                      value={regForm.college}
                      onChange={(e) => setRegForm({ ...regForm, college: e.target.value })}
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                      Department *
                    </label>
                    <select
                      value={regForm.department}
                      onChange={(e) => setRegForm({ ...regForm, department: e.target.value })}
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                    >
                      {DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                      Degree *
                    </label>
                    <select
                      value={regForm.degree}
                      onChange={(e) => setRegForm({ ...regForm, degree: e.target.value })}
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                    >
                      {DEGREES.map((deg) => (
                        <option key={deg} value={deg}>
                          {deg}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                        Admit *
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={regForm.admissionYear}
                        onChange={(e) => setRegForm({ ...regForm, admissionYear: e.target.value })}
                        placeholder="2020"
                        className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-2.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                        Pass *
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={regForm.passingYear}
                        onChange={(e) => setRegForm({ ...regForm, passingYear: e.target.value })}
                        placeholder="2024"
                        className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-2.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                      />
                    </div>
                  </div>
                </div>

                {/* Professional & Chapter Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                      Occupation *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={regForm.occupation}
                      onChange={(e) => setRegForm({ ...regForm, occupation: e.target.value })}
                      placeholder="Software Engineer / Student"
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                      Organization
                    </label>
                    <input
                      type="text"
                      value={regForm.organization}
                      onChange={(e) => setRegForm({ ...regForm, organization: e.target.value })}
                      placeholder="Organization / Dept / Company"
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                      Designation
                    </label>
                    <input
                      type="text"
                      value={regForm.designation}
                      onChange={(e) => setRegForm({ ...regForm, designation: e.target.value })}
                      placeholder="Senior Engineer / Student Scholar"
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                      Profession Group *
                    </label>
                    <select
                      value={regForm.professionGroup}
                      onChange={(e) =>
                        setRegForm({ ...regForm, professionGroup: e.target.value as MemberProfessionGroup })
                      }
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                    >
                      {PROFESSION_GROUPS.map((pg) => (
                        <option key={pg} value={pg}>
                          {pg}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                      Membership Category *
                    </label>
                    <select
                      value={regForm.category}
                      onChange={(e) => setRegForm({ ...regForm, category: e.target.value as MembershipCategory })}
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                    >
                      {MEMBERSHIP_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                      LinkedIn URL
                    </label>
                    <input
                      type="text"
                      value={regForm.linkedinUrl}
                      onChange={(e) => setRegForm({ ...regForm, linkedinUrl: e.target.value })}
                      placeholder="https://linkedin.com/in/username"
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>

                {/* Full Address, City, State & Skills */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                    Full Residential / Correspondence Address
                  </label>
                  <input
                    type="text"
                    value={regForm.address}
                    onChange={(e) => setRegForm({ ...regForm, address: e.target.value })}
                    placeholder="Village / Street, Post, Tehsil, District (as in SANGAM Directory)"
                    className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                      City / District *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={regForm.city}
                      onChange={(e) => setRegForm({ ...regForm, city: e.target.value })}
                      placeholder="Ajmer"
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                      State *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={regForm.state}
                      onChange={(e) => setRegForm({ ...regForm, state: e.target.value })}
                      placeholder="Rajasthan"
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                      Skills (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={regForm.skillsText}
                      onChange={(e) => setRegForm({ ...regForm, skillsText: e.target.value })}
                      placeholder="GATE Prep, Cloud, Mentorship"
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                    Bio / Community Objective
                  </label>
                  <textarea
                    rows={3}
                    value={regForm.bio}
                    onChange={(e) => setRegForm({ ...regForm, bio: e.target.value })}
                    placeholder="Share your background and how you would like to engage with ECA students and alumni..."
                    className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:border-gold"
                  />
                </div>

                {/* Preferences & Opt-ins */}
                <div className="bg-ivory-soft rounded-xl p-4 border border-navy/12 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={regForm.isMentor}
                      onChange={(e) => setRegForm({ ...regForm, isMentor: e.target.checked })}
                      className="mt-0.5 accent-navy"
                    />
                    <span>
                      <strong className="block text-navy">Volunteer as Mentor</strong>
                      <span className="text-navy/65">Guide juniors on GATE, UPSC, or placements</span>
                    </span>
                  </label>

                  <div className="space-y-2">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={regForm.isBloodDonor}
                        onChange={(e) => setRegForm({ ...regForm, isBloodDonor: e.target.checked })}
                        className="mt-0.5 accent-navy"
                      />
                      <span>
                        <strong className="block text-navy">Emergency Blood Donor</strong>
                        <span className="text-navy/65">List availability for campus drives</span>
                      </span>
                    </label>
                    {regForm.isBloodDonor && (
                      <select
                        value={regForm.bloodGroup}
                        onChange={(e) => setRegForm({ ...regForm, bloodGroup: e.target.value })}
                        aria-label="Blood group"
                        className="w-full bg-ivory border border-navy/20 rounded px-2.5 py-1 text-xs text-navy"
                      >
                        {["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map((bg) => (
                          <option key={bg} value={bg}>
                            Blood Group: {bg}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={regForm.privacyPublicDirectory}
                      onChange={(e) => setRegForm({ ...regForm, privacyPublicDirectory: e.target.checked })}
                      className="mt-0.5 accent-navy"
                    />
                    <span>
                      <strong className="block text-navy">Public Alumni Directory</strong>
                      <span className="text-navy/65">Show name &amp; batch (phone always private)</span>
                    </span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <p className="text-xs text-navy/65 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-gold-deep" />
                    Your profile appears immediately in the directory and can be edited anytime.
                  </p>
                  <button
                    type="submit"
                    disabled={isSubmittingReg}
                    className="btn-gold px-6 py-3 rounded-xl text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <BadgeCheck className="w-4 h-4" />
                    {isSubmittingReg ? "Submitting Registration..." : "Submit Registration & Generate ID"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </section>

      {/* Printable Membership Certificate Modal (Approved Members Only) */}
      {showCertificateModal && activeMember && activeMember.status === "Approved" && (
        <div className="fixed inset-0 z-50 bg-navy/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-ivory text-navy rounded-2xl max-w-3xl w-full p-6 sm:p-10 border-4 border-gold shadow-2xl relative">
            <div className="no-print flex items-center justify-between gap-3 pb-4 mb-6 border-b border-navy/15">
              <span className="text-xs font-bold uppercase tracking-wider text-gold-deep">
                Official Membership Certificate Preview
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-gold px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => setShowCertificateModal(false)}
                  className="btn-outline-navy p-2 rounded-lg cursor-pointer"
                  aria-label="Close certificate preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="border-2 border-navy p-6 sm:p-8 rounded-xl bg-ivory-soft relative">
              <div className="border border-gold p-6 sm:p-8 rounded-lg bg-ivory text-center space-y-5">
                <div className="flex justify-center">
                  <EcaLogo size={64} />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.24em] text-gold-deep font-bold">
                    ECA Meena Educational &amp; Welfare Association
                  </p>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-navy mt-1">
                    Certificate of Verified Membership
                  </h2>
                </div>

                <p className="text-sm text-navy/75 max-w-xl mx-auto leading-relaxed">
                  This certifies that the below-named scholar / alumnus is officially enrolled in the institutional
                  registry of the ECA Meena Educational &amp; Welfare Association under the{" "}
                  <strong>{activeMember.category}</strong> charter.
                </p>

                <div className="py-3 border-y border-gold/50">
                  <h3 className="font-editorial text-2xl sm:text-3xl font-bold text-navy">{activeMember.fullName}</h3>
                  <p className="text-xs sm:text-sm text-navy/75 mt-1">
                    {activeMember.designation} · {activeMember.organization}
                  </p>
                  <p className="text-xs text-navy/70 mt-1">
                    {activeMember.degree} ({activeMember.department}) · {activeMember.admissionYear || "—"}–
                    {activeMember.passingYear || activeMember.batchYear} · {activeMember.city}, {activeMember.state}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-3 text-left">
                  <div className="space-y-1 text-xs">
                    <p>
                      <span className="text-navy/60">Membership ID:</span>{" "}
                      <strong className="font-mono text-navy">{activeMember.id}</strong>
                    </p>
                    <p>
                      <span className="text-navy/60">Registry Status:</span>{" "}
                      <strong className="text-navy">{activeMember.status}</strong>
                    </p>
                    <p>
                      <span className="text-navy/60">Enrolled Date:</span>{" "}
                      <strong className="text-navy">{activeMember.joinedDate}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <QrCodeMatrix value={activeMember.id} size={76} />
                    <div className="text-[11px] text-navy/70 leading-snug">
                      <p className="font-bold text-navy">QR Verified Seal</p>
                      <p className="font-mono">/verify/{activeMember.id}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
