-- A first name and a last name have at most 20 characters each (AC1.2). The app has the same number in
-- src/lib/sign-up.ts. "not valid" leaves accounts from before this rule as they are; every new name is checked.
alter table public.profiles
  add constraint profiles_first_name_length check (char_length(first_name) <= 20) not valid;
alter table public.contacts
  add constraint contacts_last_name_length check (char_length(last_name) <= 20) not valid;
