export type Language = "en" | "hi";

export type AdminRole =
  | "Super Admin"
  | "President"
  | "Vice President"
  | "General Secretary"
  | "Treasurer"
  | "Education Committee"
  | "Welfare Committee"
  | "Event Coordinator"
  | "Membership Coordinator"
  | "Content Manager"
  | "Auditor"
  | string;

export type GranularPermission =
  | "view"
  | "add"
  | "edit"
  | "approve"
  | "reject"
  | "delete"
  | "export"
  | "manage_settings";

export type AdminPanelType =
  | "super_admin"
  | "association_management"
  | "finance_treasurer"
  | "content_management";

export type MembershipCategory =
  | "Life Member"
  | "Alumni Member"
  | "Student Member"
  | "Patron Member"
  | "Honorary Fellow";

export type MemberProfessionGroup =
  | "Engineer"
  | "Government Officer"
  | "Entrepreneur"
  | "Teacher / Professor"
  | "Doctor"
  | "Corporate Professional"
  | "Student";

export type ApprovalStatus =
  | "Pending"
  | "Approved"
  | "Rejected"
  | "Suspended"
  | "Blocked"
  | "Deactivated";

export type ContactVisibility = "public" | "on_request";

export interface MemberHistoryEntry {
  timestamp: string;
  actor: string;
  action: string;
  note?: string;
}

export interface Member {
  id: string;
  fullName: string;
  gender?: string;
  dateOfBirth?: string;
  email: string;
  phone: string;
  passwordHash?: string;
  firebaseUid?: string;
  assignedAdminRole?: AdminRole;
  mobileVerified: boolean;
  emailVerified: boolean;
  college: string;
  admissionYear: string;
  passingYear: string;
  batchYear: string;
  department: string;
  degree: string;
  qualification: string;
  academicPercentage?: number;
  familyIncomeInr?: number;
  occupation: string;
  organization: string;
  designation: string;
  professionGroup: MemberProfessionGroup;
  category: MembershipCategory;
  address?: string;
  city: string;
  state: string;
  linkedinUrl?: string;
  avatarDataUrl?: string;
  skills: string[];
  status: ApprovalStatus;
  rejectionReason?: string;
  joinedDate: string;
  isMentor: boolean;
  isBloodDonor: boolean;
  bloodGroup?: string;
  privacyPublicDirectory: boolean;
  phoneVisibility?: ContactVisibility;
  emailVisibility?: ContactVisibility;
  bio: string;
  profileCompletion: number;
  history: MemberHistoryEntry[];
}

export interface ScholarshipProgram {
  id: string;
  title: string;
  category: "Merit-Based" | "Need-Based" | "Girls Empowerment" | "Competitive Exam";
  amountInr: number;
  deadline: string;
  maxFamilyIncomeInr: number;
  minPercentage: number;
  eligibleLevels: string[];
  description: string;
  seatsAvailable: number;
  status: "Open" | "Closing Soon" | "Closed";
}

export interface ScholarshipApplication {
  id: string;
  scholarshipId: string;
  scholarshipTitle: string;
  studentName: string;
  memberId: string;
  batchOrYear: string;
  percentage: number;
  familyIncomeInr: number;
  statement: string;
  documentsUploaded: string[];
  documentUrls?: string[];
  status: "Submitted" | "Under Review" | "Committee Verified" | "Approved" | "Disbursed" | "Rejected";
  submittedAt: string;
  reviewedBy?: string;
  receiptCode: string;
}

export interface WelfareRequest {
  id: string;
  studentName: string;
  memberId: string;
  category:
    | "Examination Fee"
    | "Hostel & Accommodation"
    | "Laptop Assistance"
    | "Books & Material"
    | "Emergency Educational"
    | "Women Empowerment Support"
    | "Medical Emergency";
  amountRequestedInr: number;
  urgency: "Standard" | "Priority" | "Urgent";
  summary: string;
  status: "Submitted" | "Assigned" | "Verification" | "Approved" | "Resolved";
  assignedMember: string;
  submittedAt: string;
  privateConfidential: boolean;
}

export interface JobInterest {
  id: string;
  memberId: string;
  memberName: string;
  message: string;
  createdAt: string;
}

export interface JobOpportunity {
  id: string;
  title: string;
  organization: string;
  type: "PSU / Govt" | "Private" | "Internship" | "Referral" | "Remote";
  location: string;
  experience: "Fresher" | "1-3 Years" | "3+ Years";
  postedBy: string;
  referrerMemberId?: string;
  deadline: string;
  applySummary: string;
  isApproved: boolean;
  interests: JobInterest[];
}

export interface HelpRequestReply {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: string;
}

export interface HelpRequest {
  id: string;
  authorId: string;
  authorName: string;
  authorBatch: string;
  category: "Relocation" | "Medical Advice" | "Mentorship" | "Career Guidance" | "General";
  title: string;
  description: string;
  city: string;
  status: "Open" | "Resolved";
  createdAt: string;
  replies: HelpRequestReply[];
}

export interface BloodRequestResponse {
  id: string;
  donorId: string;
  donorName: string;
  createdAt: string;
}

export interface BloodRequest {
  id: string;
  requesterId: string;
  requesterName: string;
  patientName: string;
  bloodGroup: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
  unitsNeeded: number;
  city: string;
  hospital: string;
  urgency: "Standard" | "Urgent" | "Critical";
  contactPhone: string;
  status: "Open" | "Fulfilled";
  createdAt: string;
  responses: BloodRequestResponse[];
}

export interface MentorProfile {
  id: string;
  memberId: string;
  name: string;
  designation: string;
  organization: string;
  specialization: "Software & Tech" | "UPSC / RAS / Govt" | "GATE & Core Engg" | "Entrepreneurship" | "Women in Tech";
  experienceYears: number;
  slotsAvailable: string[];
  rating: number;
  sessionsCompleted: number;
}

export interface MentorshipBooking {
  id: string;
  mentorId: string;
  mentorName: string;
  studentName: string;
  topic: string;
  preferredSlot: string;
  status: "Requested" | "Confirmed" | "Completed";
  createdAt: string;
}

export interface AssociationEvent {
  id: string;
  title: string;
  category: "Annual Meet" | "Seminar" | "Career Guidance" | "Welfare Camp" | "Webinar";
  date: string;
  time: string;
  venue: string;
  mode: "In-Person" | "Hybrid" | "Online";
  registrationsCount: number;
  capacity: number;
  description: string;
  isPublished: boolean;
}

export interface EventRegistration {
  id: string;
  eventId: string;
  eventTitle: string;
  attendeeName: string;
  memberId: string;
  passCode: string;
  checkedIn: boolean;
  registeredAt: string;
}

export interface DonationRecord {
  id: string;
  receiptNo: string;
  donorName: string;
  isAnonymous: boolean;
  fund: "Scholarship Fund" | "Student Emergency Fund" | "Education Development Fund" | "General Welfare Fund" | "Girls Empowerment Fund";
  amountInr: number;
  paymentMode: "UPI" | "Bank Transfer" | "Card / Razorpay";
  date: string;
  purposeNote: string;
}

export interface ExpenseRecord {
  id: string;
  title: string;
  fund: DonationRecord["fund"];
  amountInr: number;
  beneficiaryOrVendor: string;
  date: string;
  recordedBy: string;
  voucherNo: string;
}

export interface FundSummary {
  fund: DonationRecord["fund"];
  collectedInr: number;
  utilizedInr: number;
  beneficiariesCount: number;
  description: string;
}

export interface StartupListing {
  id: string;
  companyName: string;
  founderName: string;
  batch: string;
  sector: string;
  city: string;
  stage: "Early Stage" | "Growth" | "Established MSME";
  lookingFor: string;
  summary: string;
}

export interface NewsAchievement {
  id: string;
  title: string;
  category: "Announcement" | "Student Achievement" | "Alumni Achievement" | "Govt Notification" | "Welfare Report";
  date: string;
  author: string;
  summary: string;
  featured: boolean;
}

export interface SystemNotification {
  id: string;
  recipientTarget: "Admin" | string;
  title: string;
  message: string;
  channel: "In-App" | "Email" | "OTP / SMS";
  createdAt: string;
  read: boolean;
}

export interface ComplaintRecord {
  id: string;
  memberId: string;
  memberName: string;
  subject: string;
  category: "Membership" | "Scholarship" | "Portal Issue" | "Governance";
  description: string;
  status: "Open" | "In Review" | "Resolved";
  resolutionNote?: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorRole: AdminRole;
  action: string;
  target: string;
  timestamp: string;
}

export interface StartupCriteriaBreakdown {
  teamReadinessScore: number; // max 20
  communityImpactScore: number; // max 25
  prototypeMvpScore: number; // max 25
  technicalFeasibilityScore: number; // max 15
  sustainabilityAskScore: number; // max 15
}

export interface PitchComment {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  text: string;
  createdAt: string;
}

export interface PitchEndorsement {
  id: string;
  supporterId: string;
  supporterName: string;
  supporterBatch: string;
  supporterType: "Alumni" | "Association";
  actionType: "Support & Mentor" | "Fund / Sponsor" | "Get / Hire Product";
  amountInr?: number;
  note: string;
  createdAt: string;
}

export interface PitchPost {
  id: string;
  authorId: string;
  authorName: string;
  authorBatch: string;
  authorRole: "Student" | "Freelancer" | "Final-Year Founder" | "Alumni";
  title: string;
  category: "Product Pitch" | "Final-Year Startup" | "Freelance Service" | "Research / Prototype";
  askType: "Mentorship" | "Seed Grant / Funding" | "Hire / Freelance Order" | "Beta Testers / Incubation";
  fundingGoalInr?: number;
  demoUrl?: string;
  summary: string;
  tags: string[];
  startupScore?: number;
  selectionCriteria?: StartupCriteriaBreakdown;
  selectionStatus: "Open" | "Shortlisted" | "Supported" | "Acquired / Hired";
  likesCount: number;
  likedByIds: string[];
  comments: PitchComment[];
  endorsements: PitchEndorsement[];
  createdAt: string;
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface PollItem {
  id: string;
  question: string;
  description: string;
  category?: string;
  status?: "Open" | "Closed";
  closesAt: string;
  options: PollOption[];
  votedMemberIds: string[];
}

export interface PlatformDatabase {
  dbVersion?: number;
  members: Member[];
  pitches: PitchPost[];
  polls: PollItem[];
  scholarships: ScholarshipProgram[];
  scholarshipApplications: ScholarshipApplication[];
  welfareRequests: WelfareRequest[];
  opportunities: JobOpportunity[];
  helpRequests: HelpRequest[];
  bloodRequests: BloodRequest[];
  mentors: MentorProfile[];
  mentorshipBookings: MentorshipBooking[];
  events: AssociationEvent[];
  eventRegistrations: EventRegistration[];
  donations: DonationRecord[];
  expenses: ExpenseRecord[];
  fundSummaries: FundSummary[];
  startups: StartupListing[];
  news: NewsAchievement[];
  notifications: SystemNotification[];
  complaints: ComplaintRecord[];
  rolePermissions: Record<string, GranularPermission[]>;
  auditLogs: AuditLogEntry[];
}
