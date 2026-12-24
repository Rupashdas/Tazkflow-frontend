import { createRouter, createWebHistory } from 'vue-router'
import { authGuard } from './guards'

export const router = createRouter({
	history: createWebHistory(),
	// Every new top-level path must also be added to RESERVED_SLUGS in
	// tazkflow-backend/app/Models/Workspace.php. Otherwise a workspace with that
	// slug is caught by the fixed route and can never be opened at /:workspace.
	routes: [
		{
			path: '/login',
			name: 'login',
			component: () => import('@/features/auth/LoginScreen.vue'),
			meta: { guestOnly: true },
		},
		{
			path: '/register',
			name: 'register',
			component: () => import('@/features/auth/RegisterScreen.vue'),
			meta: { guestOnly: true },
		},
		{
			path: '/forgot-password',
			name: 'forgot-password',
			component: () => import('@/features/auth/ForgotPasswordScreen.vue'),
			meta: { guestOnly: true },
		},
		{
			path: '/reset-password',
			name: 'reset-password',
			// Open to everyone: the emailed link may be opened where someone is
			// still signed in. The screen signs them out once the reset succeeds.
			component: () => import('@/features/auth/ResetPasswordScreen.vue'),
		},
		{
			path: '/verify-email',
			name: 'verify-email',
			component: () => import('@/features/auth/VerifyEmailScreen.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/email-verified',
			name: 'email-verified',
			component: () => import('@/features/auth/EmailVerifiedScreen.vue'),
		},
		{
			path: '/',
			name: 'landing',
			component: () => import('@/features/workspaces/LandingScreen.vue'),
			meta: { requiresAuth: true, requiresVerified: true },
		},
		{
			path: '/workspaces',
			name: 'workspaces',
			component: () => import('@/features/workspaces/WorkspacesScreen.vue'),
			meta: { requiresAuth: true, requiresVerified: true },
		},
		{
			path: '/get-started',
			name: 'get-started',
			component: () => import('@/features/onboarding/GetStartedScreen.vue'),
			meta: { requiresAuth: true, requiresVerified: true },
		},
		{
			path: '/welcome',
			name: 'welcome',
			component: () => import('@/features/onboarding/CreateWorkspaceScreen.vue'),
			meta: { requiresAuth: true, requiresVerified: true },
		},
		{
			path: '/welcome/:workspace/invite',
			name: 'welcome-invite',
			component: () => import('@/features/onboarding/InvitePeopleScreen.vue'),
			meta: { requiresAuth: true, requiresVerified: true },
		},
		{
			path: '/welcome/:workspace/project',
			name: 'welcome-project',
			component: () => import('@/features/onboarding/FirstProjectScreen.vue'),
			meta: { requiresAuth: true, requiresVerified: true },
		},
		{
			path: '/invitations/:token',
			name: 'invitation',
			component: () => import('@/features/invitations/InvitationScreen.vue'),
		},
		{
			path: '/:workspace',
			component: () => import('@/layouts/AppLayout.vue'),
			meta: { requiresAuth: true, requiresVerified: true },
			children: [
				{
					path: '',
					name: 'home',
					component: () => import('@/features/home/HomeScreen.vue'),
				},
				{
					path: 'projects',
					name: 'projects',
					component: () => import('@/features/projects/ProjectsScreen.vue'),
				},
				{
					path: 'tasks/:task(\\d+)',
					name: 'task',
					component: () => import('@/features/tasks/TaskScreen.vue'),
				},
				{
					path: 'projects/:project(\\d+)',
					component: () => import('@/features/projects/ProjectLayout.vue'),
					children: [
						{ path: '', name: 'project', redirect: (to) => ({ name: 'project-board', params: to.params }) },
						{
							path: 'board',
							name: 'project-board',
							component: () => import('@/features/tasks/BoardScreen.vue'),
						},
						{
							path: 'list',
							name: 'project-list',
							component: () => import('@/features/tasks/ListScreen.vue'),
						},
						{
							path: 'overview',
							name: 'project-overview',
							component: () => import('@/features/projects/OverviewScreen.vue'),
						},
						{
							path: 'settings',
							name: 'project-settings',
							component: () => import('@/features/projects/ProjectSettingsScreen.vue'),
						},
					],
				},
				{
					path: 'account',
					component: () => import('@/layouts/SettingsLayout.vue'),
					children: [
						{ path: '', redirect: (to) => ({ name: 'account-profile', params: to.params }) },
						{
							path: 'profile',
							name: 'account-profile',
							component: () => import('@/features/account/ProfileScreen.vue'),
						},
						{
							path: 'security',
							name: 'account-security',
							component: () => import('@/features/account/SecurityScreen.vue'),
						},
						{
							path: 'preferences',
							name: 'account-preferences',
							component: () => import('@/features/account/PreferencesScreen.vue'),
						},
					],
				},
				{
					path: 'settings',
					component: () => import('@/layouts/SettingsLayout.vue'),
					children: [
						{ path: '', redirect: (to) => ({ name: 'settings-general', params: to.params }) },
						{
							path: 'general',
							name: 'settings-general',
							component: () => import('@/features/workspace-settings/GeneralScreen.vue'),
						},
						{
							path: 'members',
							name: 'settings-members',
							component: () => import('@/features/members/MembersScreen.vue'),
							// SettingsLayout reads this to hide the nav item and refuse the page.
							meta: { capability: 'members.view' },
						},
						{
							// One parent, so a role's own page still marks "Roles" in the nav as open.
							path: 'roles',
							meta: { capability: 'roles.view' },
							children: [
								{ path: '', name: 'settings-roles', component: () => import('@/features/roles/RolesScreen.vue') },
								{ path: ':role', name: 'settings-role', component: () => import('@/features/roles/RoleScreen.vue') },
							],
						},
					],
				},
			],
		},
		{
			// Anything no route above matches, e.g. /a/b. A single unknown segment
			// is still /:workspace, and the API answers that one.
			path: '/:pathMatch(.*)*',
			name: 'not-found',
			component: () => import('@/features/not-found/NotFoundScreen.vue'),
		},
	],
})

router.beforeEach(authGuard)
