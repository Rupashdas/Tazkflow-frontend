import { computed } from 'vue'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { useCan } from '@/features/workspaces/useCan'
import { useWorkspaces } from '@/features/workspaces/queries'
import { layoutCopy } from './copy'

/**
 * The settings pages, grouped as the sidebar shows them. The sidebar and the
 * Ctrl K palette both read this one list, so a page a person may not open is
 * missing from both, and a group with nothing left in it is not shown.
 */
export function useNavGroups() {
	const copy = layoutCopy.settings
	const workspace = useWorkspaceStore()
	const { can } = useCan()
	const { data: workspaces } = useWorkspaces()

	// Named after the workspace, so it is clear these pages belong to it and "My account" does not.
	const workspaceName = computed(
		() => workspaces.value?.find((w) => w.slug === workspace.slug)?.name ?? copy.workspace,
	)

	return computed(() =>
		[
			{
				label: copy.myAccount,
				items: [
					{ to: `/${workspace.slug}/account/profile`, label: copy.profile },
					{ to: `/${workspace.slug}/account/security`, label: copy.security },
					{ to: `/${workspace.slug}/account/preferences`, label: copy.preferences },
				],
			},
			{
				label: workspaceName.value,
				items: [
					{ to: `/${workspace.slug}/settings/general`, label: copy.general },
					{ to: `/${workspace.slug}/settings/members`, label: copy.members, capability: 'members.view' },
					{ to: `/${workspace.slug}/settings/roles`, label: copy.roles, capability: 'roles.view' },
				],
			},
		]
			.map((group) => ({ ...group, items: group.items.filter((item) => !item.capability || can(item.capability)) }))
			.filter((group) => group.items.length > 0),
	)
}
