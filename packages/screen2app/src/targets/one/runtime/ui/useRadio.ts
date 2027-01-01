// radios sharing `group` exclude each other; the form value of the group is the picked label.
import { useEffect, useState } from "react";
import { useField } from "./Form.tsx";

const groups = new Map<string, Set<(label: string) => void>>();

export function useRadio(group: string, label: string, checked?: boolean): [boolean, () => void] {
  const [, setGroupValue] = useField(group, checked ? label : "");
  const [on, setOn] = useState(!!checked);
  useEffect(() => {
    const set = groups.get(group) ?? new Set();
    groups.set(group, set);
    const listener = (picked: string) => setOn(picked === label);
    set.add(listener);
    return () => void set.delete(listener);
  }, [group, label]);
  const pick = () => {
    setGroupValue(label);
    for (const l of groups.get(group) ?? []) l(label);
  };
  return [on, pick];
}
