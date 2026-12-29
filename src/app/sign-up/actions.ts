"use server";

import { redirect } from "next/navigation";
import { checkSignUp, israelToday, messages, type Field } from "@/lib/sign-up";
import { createClient } from "@/lib/supabase/server";

export type SignUpState = {
  errors: Partial<Record<Field, string>>;
  problem?: string;
  values: Record<string, string>;
};

/** Checks the details, then creates the account. The database checks them again. */
export async function signUp(_previous: SignUpState, formData: FormData): Promise<SignUpState> {
  const form = Object.fromEntries([...formData].map(([key, value]) => [key, String(value)]));
  const values = { ...form };
  delete values.password;
  const check = checkSignUp(form, israelToday());
  if (!check.ok) return { errors: check.errors, values };
  // The window asks before the form is sent. This is for a form that was sent without it.
  if (form.confirmed !== "yes") {
    return {
      errors: {},
      problem: "החשבון עוד לא נוצר.\nיש להקליד שוב את הסיסמה וללחוץ על יצירת חשבון.",
      values,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: check.email,
    password: check.password,
    options: { data: check.data },
  });
  if (error?.code === "user_already_exists") return { errors: { email: messages.email_taken }, values };
  // The other details were checked above, so what Supabase Auth finds invalid is the email.
  if (error?.code === "email_address_invalid" || error?.code === "validation_failed") return { errors: { email: messages.email }, values };
  if (error?.code === "weak_password") return { errors: { password: messages.password }, values };
  if (error) return { errors: {}, problem: "לא הצלחנו ליצור את החשבון.\nאפשר לנסות שוב.", values };
  redirect("/search");
}
