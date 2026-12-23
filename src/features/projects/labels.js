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
