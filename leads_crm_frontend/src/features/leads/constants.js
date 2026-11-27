export const LEAD_STATUSES = [
  {
    value: "new",
    label: "New",
    className: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  },
  {
    value: "contacted",
    label: "Contacted",
    className: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  },
  {
    value: "qualified",
    label: "Qualified",
    className: "bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300",
  },
  {
    value: "proposal",
    label: "Proposal",
    className: "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
  },
  {
    value: "won",
    label: "Won",
    className: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  },
  {
    value: "lost",
    label: "Lost",
    className: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
  },
];

export const getStatusMeta = (value) =>
  LEAD_STATUSES.find((s) => s.value === value) || { value, label: value, className: "" };