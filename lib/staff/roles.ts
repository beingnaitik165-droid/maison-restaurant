/** Mirrors the roles in the database, which has the final say. Used to show people only what they can use. */
export const ROLES = {
  owner: "Owner",
  manager: "Manager",
  receptionist: "Receptionist",
  waiter: "Waiter",
  kitchen: "Kitchen",
  cashier: "Cashier",
} as const;

export type Role = keyof typeof ROLES;
export type Me = { id: string; name: string; role: Role; email: string };

const BOSSES: Role[] = ["owner", "manager"];

export const CAN = {
  seeGuests: [...BOSSES, "receptionist"],
  seat: [...BOSSES, "receptionist", "waiter"],
  order: [...BOSSES, "waiter"],
  seeOrders: [...BOSSES, "waiter", "kitchen", "cashier"],
  cook: [...BOSSES, "kitchen"],
  bill: [...BOSSES, "cashier"],
  manage: BOSSES,
} satisfies Record<string, Role[]>;

export const can = (role: Role, what: keyof typeof CAN) => (CAN[what] as Role[]).includes(role);

/** Managers look after everyone except owners and other managers. */
export const rolesManagedBy = (role: Role) =>
  (Object.keys(ROLES) as Role[]).filter((item) => role === "owner" || (role === "manager" && !BOSSES.includes(item)));

export const STAFF_LINKS: { href: string; label: string; need?: keyof typeof CAN }[] = [
  { href: "/staff", label: "Today" },
  { href: "/staff/floor", label: "Floor" },
  { href: "/staff/reservations", label: "Reservations", need: "seeGuests" },
  { href: "/staff/orders", label: "Orders", need: "seeOrders" },
  { href: "/staff/kitchen", label: "Kitchen", need: "seeOrders" },
  { href: "/staff/bills", label: "Bills", need: "bill" },
  { href: "/staff/shifts", label: "Shifts" },
];

export const ADMIN_LINKS = [
  { href: "/admin", label: "Reports" },
  { href: "/admin/menu", label: "Menu" },
  { href: "/admin/team", label: "Team" },
  { href: "/admin/tables", label: "Tables" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/audit", label: "History" },
];
