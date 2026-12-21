export const onboardingCopy = {
	steps: {
		workspace: 'Workspace',
		invite: 'Invite people',
	},
	create: {
		title: 'Create your workspace',
		subtitle: 'A workspace holds your projects, your team and their permissions. You can create more later.',
		name: 'Workspace name',
		nameHint: 'Your company or team name.',
		slug: 'Workspace URL',
		slugHint: 'Lower-case letters, numbers and hyphens. 3 to 60 characters.',
		slugAuto: 'We’ll make a URL from the name in Latin letters. You can also type your own.',
		note: 'You will be the owner of this workspace. Three roles are ready to use:',
		roles: ['Admin', 'Member', 'Guest'],
		noteAfter: 'You can change them in settings at any time.',
		submit: 'Continue',
		cancel: 'Cancel',
		failed: 'We could not create the workspace. Please check the form and try again.',
	},
	invite: {
		title: 'Invite your team',
		subtitle: 'Each person gets an email with a link. You can invite more people later from settings.',
		later: "I'll do this later",
		noPermission: 'Only the owner and admins can invite people to this workspace.',
		rolesFailed: 'We could not load the roles, so invitations cannot be sent yet. Reload the page to try again.',
	},
}
