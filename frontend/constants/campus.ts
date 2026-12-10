export const BIT_BRANCHES = [
  "CSE",
  "IT",
  "AI/ML",
  "ECE",
  "EEE",
  "MECH",
  "CIVIL",
  "CHEM",
  "PROD",
  "MCA",
  "IMSc",
  "B.Arch",
] as const;

export const CAMPUS_ROLES = [
  { value: "STUDENT", label: "Student" },
  { value: "CR", label: "Class Rep" },
  { value: "CLUB_LEAD", label: "Club Lead" },
  { value: "Club_admin", label: "Club Admin" },
  { value: "ALUMNI", label: "Alumni" },
] as const;

export const ANNOUNCEMENT_TAGS = [
  "ALL",
  "HACKATHON",
  "WORKSHOP",
  "EVENT",
  "PLACEMENT",
  "ACADEMIC",
  "GENERAL",
] as const;

export type AnnouncementTag = Exclude<(typeof ANNOUNCEMENT_TAGS)[number], "ALL">;

export const TAG_STYLES: Record<
  string,
  { bg: string; text: string; border: string; label: string }
> = {
  HACKATHON: {
    bg: "#F3E8FF",
    text: "#6D28D9",
    border: "#DDD6FE",
    label: "Hackathon",
  },
  WORKSHOP: {
    bg: "#FEF3C7",
    text: "#B45309",
    border: "#FDE68A",
    label: "Workshop",
  },
  EVENT: {
    bg: "#E0F2FE",
    text: "#0369A1",
    border: "#BAE6FD",
    label: "Campus Event",
  },
  PLACEMENT: {
    bg: "#D1FAE5",
    text: "#047857",
    border: "#A7F3D0",
    label: "Placement",
  },
  ACADEMIC: {
    bg: "#FEE2E2",
    text: "#B91C1C",
    border: "#FECACA",
    label: "Academic",
  },
  GENERAL: {
    bg: "#F1F5F9",
    text: "#334155",
    border: "#CBD5E1",
    label: "General",
  },
};

export function getTagStyle(tag?: string) {
  const key = (tag || "GENERAL").toUpperCase();
  return TAG_STYLES[key] ?? TAG_STYLES.GENERAL;
}

export function formatRoleLabel(role?: string): string {
  if (!role) return "Student";
  const match = CAMPUS_ROLES.find(
    (r) => r.value.toUpperCase() === role.toUpperCase(),
  );
  if (match) return match.label;
  return role
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
