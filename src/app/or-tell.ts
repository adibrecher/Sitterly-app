import { unstable_rethrow } from "next/navigation";

/** Without a connection the server never answers. The screen then shows `failed`, and what was typed stays. */
export function orTell<State, Details = FormData>(
  action: (previous: State, details: Details) => Promise<State>,
  failed: State,
) {
  return async (previous: State, details: Details): Promise<State> => {
    try {
      return await action(previous, details);
    } catch (error) {
      unstable_rethrow(error); // a move to another screen, such as sign-in
      return { ...failed }; // a new answer each time, so that a screen can tell a second failure from the first
    }
  };
}
