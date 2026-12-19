export type Role = "user" | "moderator";
export type Difficulty = "easy" | "medium" | "hard";
export type AttemptMode = "random" | "mistakes" | "collection";

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  date_joined: string;
}

export interface AdminUser {
  id: number;
  username: string;
  email: string;
  role: Role;
  is_active: boolean;
  date_joined: string;
  attempts_count: number;
}

export interface CategoryShort {
  id: number;
  name: string;
  slug: string;
}

export interface Category extends CategoryShort {
  description: string;
  questions_count: number;
}

export interface AnswerOption {
  id?: number;
  text: string;
  is_correct: boolean;
}

export interface Question {
  id: number;
  category: number;
  category_detail: CategoryShort;
  text: string;
  explanation: string;
  rule_reference: string;
  difficulty: Difficulty;
  image_url: string;
  options: AnswerOption[];
  saved_id: number | null;
  created_at: string;
  updated_at: string;
}

export type QuestionPayload = Pick<
  Question,
  "category" | "text" | "explanation" | "rule_reference" | "difficulty" | "image_url" | "options"
>;

/** Question inside a running test: no correct flag, no explanation. */
export interface PublicQuestion {
  id: number;
  category: CategoryShort;
  text: string;
  difficulty: Difficulty;
  image_url: string;
  options: { id: number; text: string }[];
}

export interface AttemptItem {
  id: number;
  position: number;
  question: PublicQuestion;
  selected_option: number | null;
  is_correct: boolean | null;
  answered_at: string | null;
  correct_option: number | null;
  explanation: string | null;
  rule_reference: string | null;
}

export interface Attempt {
  id: number;
  mode: AttemptMode;
  category: CategoryShort | null;
  collection_name: string | null;
  started_at: string;
  finished_at: string | null;
  is_finished: boolean;
  score: number;
  total: number;
  answered: number;
  percent: number;
}

export interface AttemptDetail extends Attempt {
  items: AttemptItem[];
}

export interface TrialResult {
  score: number;
  total: number;
  results: {
    question: number;
    selected_option: number;
    correct_option: number;
    is_correct: boolean;
    explanation: string;
    rule_reference: string;
  }[];
}

export interface SavedQuestion {
  id: number;
  question: Question;
  note: string;
  created_at: string;
}

export interface Collection {
  id: number;
  name: string;
  description: string;
  questions_count: number;
  created_at: string;
  updated_at: string;
}

export interface CollectionDetail extends Collection {
  questions: Question[];
}

export interface Stats {
  attempts_finished: number;
  avg_percent: number;
  best_percent: number;
  questions_answered: number;
  mistakes_to_review: number;
  saved_questions: number;
  collections: number;
  by_category: {
    category_id: number;
    category_name: string;
    answered: number;
    correct: number;
    accuracy: number;
  }[];
  recent_attempts: { id: number; finished_at: string; score: number; total: number; percent: number }[];
}

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ApiError {
  status: number;
  message: string;
  details: Record<string, string[]> | string[] | null;
}

export type QueryParams = Record<string, string | number | boolean | undefined | null>;
