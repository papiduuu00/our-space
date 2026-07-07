export type Profile = {
  id: string;
  name: string;
  color: string; // "kinga" | "david" | any token key
  created_at: string;
};

export type CalendarEvent = {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  start_at: string; // ISO timestamptz
  end_at: string | null;
  all_day: boolean;
  color: string | null;
  created_by: string | null;
  created_at: string;
};

export type ShoppingItem = {
  id: string;
  name: string;
  category: string;
  quantity: string | null;
  is_done: boolean;
  created_by: string | null;
  created_at: string;
};

export type Meal = {
  id: string;
  title: string;
  description: string | null; // recipe / notes
  rating: number | null; // 1..5
  cooked_on: string | null; // date
  created_by: string | null;
  created_at: string;
};

export type MealPhoto = {
  id: string;
  meal_id: string;
  path: string; // storage path in the meal-photos bucket
  created_at: string;
};

export type Note = {
  id: string;
  title: string | null;
  body: string;
  pinned: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type GoalType = "goal" | "idea" | "plan" | "date";
export type GoalStatus = "open" | "done";

export type Goal = {
  id: string;
  title: string;
  detail: string | null;
  type: GoalType;
  status: GoalStatus;
  target_date: string | null;
  created_by: string | null;
  created_at: string;
};

export type SavingsGoal = {
  id: string;
  title: string;
  target_amount: number;
  saved_amount: number;
  currency: string;
  created_by: string | null;
  created_at: string;
};
