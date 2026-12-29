"use client";

import { useSearchParams } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { cities } from "@/lib/cities";
import { fromQuery, toQuery } from "@/lib/search";
import { orTell } from "../or-tell";
import { PickList } from "../pick-list";
import { TimeFields } from "../time-fields";
import { search, type SearchState } from "./actions";
import form from "../form.module.css";
import screen from "../screen.module.css";

const run = orTell<SearchState, string>(search, { errors: {}, problem: "לא הצלחנו לחפש.\nאפשר לנסות שוב." });

/** The choice that opens a field for typing a name. */
const other = "other";

const neighborhoodsOf = (id: string): readonly string[] => cities.find((city) => city.id === id)?.neighborhoods ?? [];

/** The regular search (AC3.4, AC3.9, AC3.10). It starts from the search in the address, if there is one. */
export function SearchForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState(run, { errors: {} });
  const start = fromQuery(useSearchParams());
  const [times, setTimes] = useState({ month: start.month, day: start.day, start: start.start, end: start.end });
  const [city, setCity] = useState(start.city);
  const isTyped = start.neighborhood !== "" && !neighborhoodsOf(start.city).includes(start.neighborhood);
  const [neighborhood, setNeighborhood] = useState(isTyped ? other : start.neighborhood);
  const [typed, setTyped] = useState(isTyped ? start.neighborhood : "");
  const formRef = useRef<HTMLFormElement>(null);

  // After a refused search, move to the first field to fix.
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [state]);

  return (
    <form
      ref={formRef}
      noValidate
      className={form.form}
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const query = toQuery({ city, neighborhood: neighborhood === other ? typed : neighborhood, ...times });
        // Kept in the address, so that the browser's back button finds the form filled.
        window.history.replaceState(null, "", `/search?${query}`);
        startTransition(() => action(query));
      }}
    >
      <div className={screen.numbers}>
        <PickList
          name="city"
          label="עיר"
          required
          options={cities.map(({ id, name }) => ({ value: id, label: name }))}
          value={city}
          error={state.errors.city}
          onChange={(value) => {
            if (value === city) return;
            setCity(value);
            // The neighborhoods belong to a city.
            setNeighborhood("");
            setTyped("");
          }}
        />
        <PickList
          name="neighborhood"
          label="שכונה"
          note="(לא חובה)"
          options={
            city
              ? [
                  { value: "", label: "לא משנה" },
                  ...neighborhoodsOf(city).map((name) => ({ value: name, label: name })),
                  { value: other, label: "אחרת" },
                ]
              : []
          }
          empty="יש לבחור עיר קודם."
          value={neighborhood}
          onChange={setNeighborhood}
        />
      </div>
      {neighborhood === other && (
        <div className={form.field}>
          <label htmlFor="typed">שם השכונה</label>
          <input
            id="typed"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            aria-invalid={state.errors.neighborhood ? true : undefined}
            aria-describedby={state.errors.neighborhood ? "typed-error" : undefined}
          />
          {state.errors.neighborhood && (
            <p id="typed-error" className={form.error}>
              {state.errors.neighborhood}
            </p>
          )}
        </div>
      )}
      <TimeFields chosen={times} onChange={setTimes} errors={state.errors} today={today} required />
      {state.problem && !pending && (
        <p role="alert" className={form.problem}>
          {state.problem}
        </p>
      )}
      <button type="submit" className={form.primary} aria-disabled={pending}>
        {pending ? "מחפשים..." : "חיפוש"}
      </button>
    </form>
  );
}
