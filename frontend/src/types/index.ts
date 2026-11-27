export type Intent = "CAN_HELP" | "SEEKING" | "INTERESTED_IN";
export type EduStatus = "PAST" | "CURRENT" | "TARGET";
export type TaskStatus = "todo" | "in_progress" | "done";
export type Color = "sun" | "tomato" | "mint" | "lilac" | "sky" | "pink";

export interface SchoolBrief {
  id: number;
  name: string;
  short_name: string;
  city: string;
  country: string;
  emoji: string;
}

export interface School extends SchoolBrief {
  lat: number;
  lng: number;
  website: string;
  description: string;
  school_type: string;
  fields: string[];
  levels: string[];
  programme_count: number;
}

export interface Programme {
  id: number;
  school_id: number;
  name: string;
  level: string;
  field: string;
  description: string;
}

export interface Company {
  id: number;
  name: string;
  city: string;
  country: string;
  website: string;
  sector: string;
  description: string;
}

export interface ProfileCard {
  id: number;
  full_name: string;
  headline: string;
  avatar_emoji: string;
  avatar_color: Color;
  city_current: string;
  origin_country: string;
  current_school: SchoolBrief | null;
  role: string;
}

export interface EducationRecord {
  id: number;
  status: EduStatus;
  programme: string;
  start_year: number | null;
  end_year: number | null;
  attendance_verified: boolean;
  school: SchoolBrief;
}

export interface Experience {
  id: number;
  title: string;
  kind: string;
  field: string;
  year: number | null;
  description: string;
  company: Company;
}

export interface ProfileTag {
  slug: string;
  label: string;
  kind: "need" | "skill";
  intent: Intent;
}

export interface ConnectionState {
  id: number;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  outgoing: boolean;
}

export interface Profile extends ProfileCard {
  bio: string;
  city_destination: string;
  languages: string[];
  is_international: boolean;
  needs_visa: boolean;
  study_year: string;
  housing_status: "looking" | "found" | "not_needed";
  arrival_stage: "before_arrival" | "just_arrived" | "settled";
  internship_status: "looking" | "found" | "not_looking";
  education: EducationRecord[];
  experiences: Experience[];
  tags: ProfileTag[];
  email?: string;
  connection?: ConnectionState | null;
}

export interface Tag {
  slug: string;
  label: string;
  kind: "need" | "skill";
}

export interface ResourceBrief {
  id: number;
  slug: string;
  kind: "city_guide" | "admin_guide" | "housing";
  title: string;
  summary: string;
  emoji: string;
  country: string;
  city: string | null;
  category: string;
  last_verified: string | null;
}

export interface Resource extends ResourceBrief {
  sections: { title: string; emoji?: string; body: string; items: string[] }[];
  steps: string[];
  documents: string[];
  links: { label: string; url: string }[];
}

export interface Helper {
  profile: ProfileCard;
  score: number;
  reasons: string[];
}

export interface Task {
  id: number;
  key: string;
  title: string;
  description: string;
  category: string;
  emoji: string;
  status: TaskStatus;
  due_date: string | null;
  need: string | null;
  resources: ResourceBrief[];
  helpers: Helper[];
}

export interface Progress {
  total: number;
  done: number;
  in_progress: number;
  percent: number;
}

export interface Roadmap {
  progress: Progress;
  tasks: Task[];
}

export interface Need {
  key: string;
  label: string;
  emoji: string;
  weights: Record<string, number>;
}

export interface Recommendation {
  profile: ProfileCard;
  score: number;
  percent: number;
  reasons: string[];
  connection: ConnectionState | null;
}

export interface QuestionBrief {
  id: number;
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  city: string | null;
  school: SchoolBrief | null;
  author: ProfileCard;
  answer_count: number;
  status: "SOLVED" | "UNSOLVED";
  created_at: string;
}

export interface Answer {
  id: number;
  body: string;
  source_url: string | null;
  created_at: string;
  author: ProfileCard;
  votes: number;
  voted_by_me: boolean;
  accepted: boolean;
}

export interface Question extends QuestionBrief {
  body: string;
  answers: Answer[];
  is_mine: boolean;
}

export interface Connection {
  id: number;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  outgoing: boolean;
  message: string;
  need: string | null;
  created_at: string;
  other: ProfileCard;
  last_message: { body: string; mine: boolean; created_at: string } | null;
}

export interface ChatMessage {
  id: number;
  body: string;
  mine: boolean;
  created_at: string;
}

export interface Duplicate {
  kind: string;
  id: number;
  name: string;
  city: string;
  reason: string;
  similarity: number;
}

export interface Submission {
  id: number;
  kind: "school" | "company" | "programme";
  payload: Record<string, any>;
  status: "PENDING" | "APPROVED" | "REJECTED";
  review_note: string;
  created_at: string;
  reviewed_at: string | null;
  created_entity_id: number | null;
  submitter: ProfileCard;
  sources: { url: string; label: string }[];
  school?: SchoolBrief | null;
  duplicates?: Duplicate[];
}
