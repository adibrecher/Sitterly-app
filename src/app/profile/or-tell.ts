import { unstable_rethrow } from "next/navigation";

/** Without a connection the server never answers. The screen then shows `failed`, and what she typed stays. */
export function orTell<State>(action: (previous: State, form: FormData) => Promise<State>, failed: State) {
  return async (previous: State, form: FormData): Promise<State> => {
    try {
      return await action(previous, form);
    } catch (error) {
      unstable_rethrow(error); // a move to another screen, such as sign-in
      return failed;
    }
  };
}
