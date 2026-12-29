"use client";

import { dayOptions, hourOptions, monthOptions, type TimeErrors, type TimeField } from "@/lib/times";
import { PickList } from "./pick-list";
import screen from "./screen.module.css";

export type Times = Record<TimeField, string>;
export const noTimes: Times = { month: "", day: "", start: "", end: "" };

/** The lists of month, day and hours, for free hours and for search (AC3.10). `today` is the date in Israel. */
export function TimeFields(props: {
  chosen: Times;
  onChange: (times: Times) => void;
  errors: TimeErrors;
  today: string;
  autoFocus?: boolean;
  required?: boolean;
}) {
  const { chosen, errors, today } = props;
  const pick = (field: TimeField, label: string) => ({
    name: field,
    label,
    value: chosen[field],
    error: errors[field],
    required: props.required,
    onChange: (value: string) =>
      // The days belong to a month, so another month clears the day.
      props.onChange({ ...chosen, ...(field === "month" && value !== chosen.month && { day: "" }), [field]: value }),
  });

  return (
    <>
      <div className={`${screen.numbers} ${screen.times}`}>
        <PickList {...pick("month", "חודש")} options={monthOptions(today)} autoFocus={props.autoFocus} />
        <PickList
          {...pick("day", "יום")}
          options={chosen.month ? dayOptions(chosen.month, today) : []}
          empty="יש לבחור חודש קודם."
        />
        <PickList {...pick("start", "משעה")} options={hourOptions} />
        <PickList {...pick("end", "עד שעה")} options={hourOptions} />
      </div>
      <p className={screen.note}>שעת סיום מוקדמת משעת ההתחלה היא ביום למחרת.</p>
    </>
  );
}
