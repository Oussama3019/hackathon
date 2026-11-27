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
  /** what students who leave pass on for this step (a room, a bike, tips…) */
  handover_items: StepHandoverItem[];
  /** open quests that help with this step (my own first) */
  quests: QuestCard[];
  /** a tip card from students who already did it */
  knowledge: KnowledgeBrief[];
  /** the quest to post when stuck, pre-filled */
  ask: StepAsk | null;
  link: { to: string; label: string } | null;
}

export interface StepAsk {
  step: string;
  category: QuestCategory;
  mode: string;
  kind: string;
  title: string;
}

/** a roadmap step, as referenced from a quest */
export interface StepRef {
  key: string;
  title: string;
  status: TaskStatus;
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
  quest_xp: number;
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

/* =========================================================== Quest System */
export type QuestCategory = "find_exchange" | "social" | "help_learn" | "challenge";
export type QuestStatus =
  | "OPEN"
  | "JOINED"
  | "IN_PROGRESS"
  | "AWAITING_CONFIRMATION"
  | "COMPLETED"
  | "CANCELLED"
  | "EXPIRED"
  | "DISPUTED";

export interface RewardPreview {
  xp: number;
  coins: number;
  label: string;
  who: string;
}

export interface QuestCard {
  id: number;
  category: QuestCategory;
  mode: "request" | "offer" | "event" | "challenge";
  kind: string;
  title: string;
  excerpt: string;
  city: string;
  area: string;
  online: boolean;
  visibility: "public" | "city";
  status: QuestStatus;
  start_at: string | null;
  deadline: string | null;
  max_participants: number | null;
  price: number | null;
  details: Record<string, any>;
  sponsor: string | null;
  created_at: string;
  completed_at: string | null;
  creator: ProfileCard;
  participants_count: number;
  waitlist_count: number;
  spots_left: number | null;
  participant_avatars: ProfileCard[];
  reward: RewardPreview;
  chain: { id: number; title: string; emoji: string; position: number; total: number } | null;
  my_role: "creator" | "participant" | "waitlisted" | null;
  /** on the board: the roadmap step of mine this quest helps with */
  for_step?: StepRef | null;
}

export interface KnowledgeBrief {
  id: number;
  title: string;
  summary: string;
  city: string;
  category: QuestCategory;
  kind: string;
  published_at: string | null;
  last_reviewed_at: string | null;
  contributors: ProfileCard[];
  source_quest: { id: number; title: string } | null;
  tips_count: number;
}

export interface KnowledgeCard extends KnowledgeBrief {
  experience: { duration: string; difficulties: string[] };
  recommendations: { advice: string[]; documents: string[]; tips: { name: string; text: string }[] };
  official: { label: string; url: string }[];
}

export interface QuestDetail extends QuestCard {
  description: string;
  roadmap_step: StepRef | null;
  participants: { profile: ProfileCard; status: string; joined_at: string; message: string }[];
  completions: { profile: ProfileCard; status: "PENDING" | "CONFIRMED" | "DISPUTED" }[];
  contributions: { id: number; profile: ProfileCard; role: string; description: string; status: string }[];
  steps: { key: string; label: string; done: boolean }[];
  knowledge_card: KnowledgeBrief | null;
  related_knowledge: KnowledgeBrief[];
  can: Record<
    | "join"
    | "leave"
    | "complete"
    | "confirm"
    | "cancel"
    | "contribute"
    | "verify"
    | "write_knowledge"
    | "add_tip"
    | "report",
    boolean
  >;
}

export interface Earned {
  profile_id: number;
  xp: number;
  coins: number;
  reason: string;
}

export interface ChainBrief {
  id: number;
  title: string;
  description: string;
  city: string;
  emoji: string;
  status: string;
  creator: ProfileCard;
  progress: { done: number; total: number; percent: number };
  stops: { position: number; title: string; category: QuestCategory; status: QuestStatus }[];
  contributors_count: number;
}

export interface ChainDetail extends ChainBrief {
  items: { position: number; quest: QuestCard }[];
  contributors: ProfileCard[];
  next_position: number | null;
}

export interface Level {
  level: number;
  name: string;
  xp: number;
  next_at: number | null;
  progress: number;
}

export interface Reputation {
  quest_xp: number;
  level: Level;
  stats: { quests_completed: number; students_helped: number; events: number; contributions: number; knowledge_cards: number };
  badges: { key: string; label: string; emoji: string }[];
  track_record: "new" | "established";
}

export interface Redemption {
  id: number;
  code: string;
  status: string;
  redeemed_at: string;
  reward: { id: number; title: string; partner_name: string; emoji: string; conditions: string };
}

export interface Wallet extends Reputation {
  coins: number;
  history: { currency: "XP" | "CC"; amount: number; reason: string; quest_id: number | null; created_at: string }[];
  redemptions: Redemption[];
  daily_xp_cap: number;
}

export interface ShopReward {
  id: number;
  partner_name: string;
  title: string;
  description: string;
  emoji: string;
  coin_cost: number;
  stock: number;
  conditions: string;
  expiry_date: string | null;
  available: boolean;
  affordable: boolean;
}

/* ------------------------------------------------------------------ Handover */
export type ItemKind = "room" | "furniture" | "bike" | "kitchen" | "books" | "tips" | "contacts" | "other";

export interface HandoverRequestView {
  id: number;
  profile: ProfileCard;
  message: string;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  created_at: string;
}

export interface HandoverItem {
  id: number;
  kind: ItemKind;
  title: string;
  description: string;
  price: number | null;
  price_unit: "" | "month";
  status: "AVAILABLE" | "TAKEN";
  taken_by: ProfileCard | null;
  requests_count: number;
  my_request: "PENDING" | "ACCEPTED" | "DECLINED" | null;
  /** only for the student who leaves */
  requests?: HandoverRequestView[];
}

export interface HandoverMatch {
  score: number;
  percent: number;
  reasons: string[];
}

export interface HandoverBrief {
  id: number;
  profile: ProfileCard;
  city: string;
  school: { id: number; short_name: string; emoji: string } | null;
  leaving_on: string;
  heading_to: string;
  items_available: number;
  items_total: number;
  preview: { kind: ItemKind; title: string }[];
  mine: boolean;
  match: HandoverMatch | null;
}

export interface Handover extends HandoverBrief {
  note: string;
  items: HandoverItem[];
}

export interface Arrival {
  city: string;
  school: { id: number; short_name: string; emoji: string } | null;
  arriving_on: string | null;
  saved: boolean;
}

/** an item shown inside a roadmap step */
export interface StepHandoverItem extends HandoverItem {
  handover: HandoverBrief;
}
