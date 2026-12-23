/** What the API's values are called on screen, and their colour. The order is the order of every menu. */
export const STATUSES = {
	planning: { label: 'Planning', tone: 'slate' },
	in_progress: { label: 'In progress', tone: 'sky' },
	on_hold: { label: 'On hold', tone: 'gold' },
	completed: { label: 'Completed', tone: 'lime' },
}

export const PRIORITIES = {
	urgent: { label: 'Urgent', tone: 'coral' },
	high: { label: 'High', tone: 'gold' },
	medium: { label: 'Medium', tone: 'sky' },
	low: { label: 'Low', tone: 'slate' },
}

/** For SelectField. */
export const optionsOf = (labels) => Object.entries(labels).map(([value, { label }]) => ({ value, label }))

/** Project roles, highest first. */
export const ROLE_LABELS = {
	owner: { label: 'Owner', hint: 'Everything, also deleting the project', tone: 'gold' },
	admin: { label: 'Admin', hint: 'Settings, people and the board', tone: 'coral' },
	member: { label: 'Member', hint: 'Work on tasks, comments and files', tone: 'sky' },
	viewer: { label: 'Viewer', hint: 'Read only', tone: 'slate' },
}

const ROLES = Object.keys(ROLE_LABELS)

/** The roles someone may hand out: their own and everything below it. */
export const rolesUpTo = (role) => ROLES.slice(ROLES.indexOf(role)).map((value) => ({ value, ...ROLE_LABELS[value] }))

/**
 * A start and no end is work that never finishes. Inferred, not stored.
 * Finished and archived projects are left out, the same way isAtRisk leaves
 * them out on the server: "Completed" beside "Ongoing" contradicts itself.
 */
export const isOngoing = ({ start_date, end_date, status, archived_at }) =>
	Boolean(start_date) && !end_date && status !== 'completed' && !archived_at
