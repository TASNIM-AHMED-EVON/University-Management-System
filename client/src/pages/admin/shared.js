import { useEffect, useState } from "react";
import { api } from "../../api/client";

export const TERM_CODES = ["1-1", "1-2", "2-1", "2-2", "3-1", "3-2", "4-1", "4-2"];

/** Flat list of every department + institute name the admin may pick from. */
export function useAllDepartments() {
  const [groups, setGroups] = useState(null);
  useEffect(() => {
    api.adminDepartments().then(setGroups).catch(() => {});
  }, []);
  return groups
    ? [
        ...groups.faculties.flatMap((g) => g.departments.map((d) => d.name)),
        ...groups.institutes.map((inst) => inst.name),
      ]
    : [];
}
