<script setup>
import { computed, ref } from 'vue'
import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { MoreHorizontal, RotateCcw, Search, SearchX } from 'lucide-vue-next'
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger } from 'reka-ui'
import Avatar from '@/ui/Avatar.vue'
import Button from '@/ui/Button.vue'
import ConfirmDialog from '@/ui/ConfirmDialog.vue'
import SelectField from '@/ui/SelectField.vue'
import { api, endsSession, errorMessage } from '@/lib/api'
import { fill } from '@/lib/fill'
import { useDebounced } from '@/lib/useDebounced'
import { formatDate } from '@/lib/intl'
import { toast } from '@/lib/toast'
import { useAuthStore } from '@/stores/useAuthStore'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { useCan } from '@/features/workspaces/useCan'
import { useCurrentWorkspace } from '@/features/workspaces/queries'
import { useGrantableRoles } from '@/features/roles/useGrantableRoles'
import { useMembers } from './queries'
import { membersCopy } from './copy'

const copy = membersCopy.list
const auth = useAuthStore()
const workspace = useWorkspaceStore()
const queryClient = useQueryClient()
const { can } = useCan()
const { roles, grantable, grantableRoles } = useGrantableRoles()

const search = ref('')
// Ask the API once typing pauses, not on every keystroke.
const { settled: searched, now: searchNow } = useDebounced(computed(() => search.value.trim()))

// A role id or 'none', and 'active' or 'deactivated'. 'all' leaves the filter out.
const roleFilter = ref('all')
const statusFilter = ref('all')
const filtered = computed(() => roleFilter.value !== 'all' || statusFilter.value !== 'all')

// A button press needs no pause: empty everything at once so the list is back now.
function clearFilters() {
	search.value = ''
	searchNow('')
	roleFilter.value = 'all'
	statusFilter.value = 'all'
}

// The roles come from roles.view; without it there is nothing to pick from.
const roleFilterOptions = computed(() => [
	{ value: 'all', label: copy.allRoles },
	...(roles.value ?? []).map((role) => ({ value: String(role.id), label: role.label })),
	{ value: 'none', label: copy.noRole },
])

const statusFilterOptions = [
	{ value: 'all', label: copy.allStatuses },
	{ value: 'active', label: copy.active },
	{ value: 'deactivated', label: copy.deactivated },
]

const { data, isPending, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useMembers({
	search: searched,
	role: roleFilter,
	status: statusFilter,
})

const members = computed(() => data.value?.pages.flatMap((page) => page.data) ?? [])

const joined = (member) => copy.joined.replace('{date}', formatDate(member.joined_at, auth.user.preferences))

const roleOptions = computed(() => grantableRoles.value.map((role) => ({ value: String(role.id), label: role.label })))

/** Whether the row's actions (access, removal) are offered for this person. */
const manageable = (member) =>
	can('members.manage') && !member.is_owner && member.id !== auth.user.id && grantable(member.role)

/** The role becomes a dropdown only when there is a role to pick. */
const roleEditable = (member) => manageable(member) && roleOptions.value.length > 0

const membersKey = () => ['workspace', workspace.slug, 'members']

const {
	mutate: changeRole,
	isPending: changingRole,
	variables: roleChange,
} = useMutation({
	mutationFn: ({ member, roleId }) => api.patch(`/api/members/${member.id}/role`, { role_id: Number(roleId) }),
	onSuccess: ({ data }) => toast(fill(copy.roleChanged, { name: data.data.name, role: data.data.role.label })),
	onError: (error) => {
		if (!endsSession(error)) toast(errorMessage(error, copy.roleFailed), 'error')
	},
	onSettled: () => {
		queryClient.invalidateQueries({ queryKey: membersKey() })
		// Each role shows how many hold it.
		queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'roles'] })
	},
})

/** Set one member's is_active in every cached page of every search. */
function setActive(memberId, isActive) {
	queryClient.setQueriesData(
		{ queryKey: membersKey() },
		(data) =>
			data && {
				...data,
				pages: data.pages.map((page) => ({
					...page,
					data: page.data.map((item) => (item.id === memberId ? { ...item, is_active: isActive } : item)),
				})),
			},
	)
}

// The value wanted is sent, not "flip it", so a second press or another
// admin's press at the same moment cannot undo it.
const { mutate: setAccess } = useMutation({
	mutationFn: ({ member, isActive }) => api.patch(`/api/members/${member.id}/active`, { is_active: isActive }),
	// Optimistic: the row changes now. Keep what was there to put back on failure.
	onMutate: async ({ member, isActive }) => {
		await queryClient.cancelQueries({ queryKey: membersKey() })
		const before = queryClient.getQueriesData({ queryKey: membersKey() })
		setActive(member.id, isActive)
		return { before }
	},
	onSuccess: ({ data }) => toast(fill(data.data.is_active ? copy.nowActivated : copy.nowDeactivated, { name: data.data.name })),
	onError: (error, variables, context) => {
		for (const [key, value] of context?.before ?? []) queryClient.setQueryData(key, value)
		if (!endsSession(error)) toast(errorMessage(error, copy.toggleFailed), 'error')
	},
	onSettled: () => queryClient.invalidateQueries({ queryKey: membersKey() }),
})

const { data: currentWorkspace } = useCurrentWorkspace()
const removing = ref(null) // the member the dialog asks about
const removeError = ref('')

const removeOpen = computed({
	get: () => removing.value !== null,
	set: (open) => {
		// Stays open until the answer comes, so the answer lands on this dialog
		// and not on one opened for someone else meanwhile.
		if (!open && !removingNow.value) removing.value = null
	},
})

function askRemove(member) {
	removeError.value = ''
	removing.value = member
	askedId = member.id
}

// The dialog opens from a menu item that is gone by the time it closes. Focus goes
// back to that member's ⋯ button, or to the search box once the member is removed.
let askedId = null
const searchInput = ref(null)
const removeReturnFocus = () =>
	(askedId !== null && document.querySelector(`[data-actions-for="${askedId}"]`)) || searchInput.value

/** Whether the dialog still asks about this member. */
const asksAbout = (member) => removing.value?.id === member.id

const { mutate: remove, isPending: removingNow } = useMutation({
	mutationFn: (member) => api.delete(`/api/members/${member.id}`),
	onSuccess: (_, member) => {
		toast(fill(copy.removed, { name: member.name }))
		if (asksAbout(member)) {
			askedId = null // the row is about to go
			removing.value = null
		}
	},
	onError: (error, member) => {
		// Shown in the dialog, which is still open, next to the button they pressed.
		if (!endsSession(error) && asksAbout(member)) removeError.value = errorMessage(error, copy.removeFailed)
	},
	onSettled: () => {
		queryClient.invalidateQueries({ queryKey: membersKey() })
		queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'roles'] })
	},
})
</script>

<template>
	<div>
		<div class="mb-4 flex flex-wrap gap-3 @max-xl:flex-col">
			<label class="relative block w-[360px] @max-xl:w-full">
				<span class="sr-only">{{ copy.search }}</span>
				<Search class="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-icon-muted" aria-hidden="true" />
				<input
					ref="searchInput"
					v-model="search"
					type="search"
					:placeholder="copy.search"
					class="h-[50px] w-full rounded-control border border-border-strong bg-surface pl-11 pr-4 text-[16px] text-text placeholder:text-muted"
				/>
			</label>

			<SelectField
				v-if="roles"
				v-model="roleFilter"
				:options="roleFilterOptions"
				:aria-label="copy.roleFilter"
				class="w-[184px] @max-xl:w-full"
			/>

			<SelectField
				v-model="statusFilter"
				:options="statusFilterOptions"
				:aria-label="copy.statusFilter"
				class="w-[184px] @max-xl:w-full"
			/>

			<!-- Only when something is narrowing the list; pushed to the row's right end. -->
			<Button v-if="search || filtered" variant="ghost" class="ml-auto @max-xl:ml-0" @click="clearFilters">
				<RotateCcw class="size-4" aria-hidden="true" />
				{{ copy.resetFilters }}
			</Button>
		</div>

		<div v-if="isPending" class="space-y-2">
			<div v-for="n in 4" :key="n" class="h-[72px] animate-pulse rounded-card bg-surface-subtle" />
		</div>

		<div v-else-if="isError" class="rounded-card border border-border bg-surface p-8 shadow-card">
			<h2 class="text-[20px] font-semibold text-text">{{ copy.errorTitle }}</h2>
			<button class="mt-4 text-[15px] font-semibold text-accent-text" @click="refetch()">{{ copy.retry }}</button>
		</div>

		<div
			v-else-if="members.length === 0"
			class="flex flex-col items-center rounded-card border border-border bg-surface px-8 py-14 text-center shadow-card"
		>
			<div class="flex size-12 items-center justify-center rounded-card bg-accent-soft">
				<SearchX class="size-6 text-accent-soft-text" aria-hidden="true" />
			</div>
			<h2 class="mt-5 max-w-[520px] break-words text-[20px] font-semibold text-text">
				{{ searched ? fill(copy.noMatchTitle, { search: searched }) : copy.noFilterMatchTitle }}
			</h2>
			<p class="mt-2 max-w-[420px] text-secondary">{{ searched && !filtered ? copy.noMatchBody : copy.noFilterMatchBody }}</p>
			<Button variant="secondary" class="mt-6" @click="clearFilters">
				{{ filtered ? copy.clearFilters : copy.clearSearch }}
			</Button>
		</div>

		<!-- @container: a row breaks into two lines when the list itself is narrow, on a phone or beside two sidebars. -->
		<ul v-else class="@container divide-y divide-divider rounded-card border border-border bg-surface shadow-card">
			<li v-for="member in members" :key="member.id" class="flex min-h-[72px] flex-wrap items-center gap-4 px-5 py-3 @max-2xl:gap-y-2">
				<Avatar :name="member.name" :src="member.avatar" />

				<!-- Two lines: avatar 44 + actions 44 + two gaps 32 leave the rest for the name. -->
				<div class="min-w-0 flex-1 @max-2xl:basis-[calc(100%-120px)]">
					<p class="flex items-center gap-2 text-[15px] font-semibold text-text">
						<span class="truncate">{{ member.name }}</span>
						<span v-if="member.id === auth.user.id" class="shrink-0 font-normal text-muted">{{ copy.you }}</span>
						<span
							v-if="member.is_owner"
							class="shrink-0 rounded-chip bg-accent-soft px-2 py-0.5 text-[14px] font-semibold text-accent-soft-text"
						>
							{{ copy.owner }}
						</span>
					</p>
					<p class="truncate text-[14px] text-muted">{{ member.email }}</p>
				</div>

				<div class="w-[180px] shrink-0 @max-2xl:order-last @max-2xl:ml-[60px] @max-2xl:w-auto @max-2xl:min-w-0 @max-2xl:flex-1">
					<SelectField
						v-if="roleEditable(member)"
						:model-value="String(member.role?.id ?? '')"
						:options="roleOptions"
						:aria-label="fill(copy.roleLabel, { name: member.name })"
						:disabled="changingRole && roleChange?.member.id === member.id"
						class="w-full"
						@update:model-value="(roleId) => changeRole({ member, roleId })"
					/>
					<span v-else class="block truncate text-[15px] text-secondary">{{ member.role?.label ?? copy.noRole }}</span>
				</div>

				<!-- The word, not just the colour, says which state it is. -->
				<span class="w-[120px] shrink-0 @max-2xl:order-last @max-2xl:w-auto">
					<span
						class="rounded-chip px-2 py-1 text-[14px] font-medium"
						:class="member.is_active ? 'bg-success-soft text-success-text' : 'bg-surface-subtle text-muted'"
					>
						{{ member.is_active ? copy.active : copy.deactivated }}
					</span>
				</span>

				<span class="w-[150px] shrink-0 text-[14px] text-muted @max-2xl:hidden">{{ joined(member) }}</span>

				<div class="flex w-11 shrink-0 justify-end">
					<DropdownMenuRoot v-if="manageable(member)">
						<DropdownMenuTrigger
							:aria-label="fill(copy.actions, { name: member.name })"
							:data-actions-for="member.id"
							class="flex size-10 items-center justify-center rounded-control text-icon-muted hover:bg-surface-subtle hover:text-text"
						>
							<MoreHorizontal class="size-5" aria-hidden="true" />
						</DropdownMenuTrigger>
						<DropdownMenuPortal>
							<DropdownMenuContent
								align="end"
								:side-offset="6"
								class="z-50 w-[200px] rounded-card border border-border bg-surface p-2 shadow-popover"
							>
								<DropdownMenuItem
									class="cursor-pointer rounded-nav px-3 py-2.5 text-[15px] text-text outline-none data-highlighted:bg-surface-subtle"
									@select="setAccess({ member, isActive: !member.is_active })"
								>
									{{ member.is_active ? copy.deactivate : copy.activate }}
								</DropdownMenuItem>
								<DropdownMenuItem
									class="cursor-pointer rounded-nav px-3 py-2.5 text-[15px] text-danger-text outline-none data-highlighted:bg-danger-soft"
									@select="askRemove(member)"
								>
									{{ copy.remove }}
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenuPortal>
					</DropdownMenuRoot>
				</div>
			</li>
		</ul>

		<div v-if="!isPending && !isError && hasNextPage" class="mt-4 flex justify-center">
			<Button variant="secondary" :loading="isFetchingNextPage" @click="fetchNextPage()">{{ copy.loadMore }}</Button>
		</div>

		<ConfirmDialog
			v-model:open="removeOpen"
			:title="fill(copy.removeTitle, { name: removing?.name ?? '' })"
			:body="fill(copy.removeBody, { name: removing?.name ?? '', workspace: currentWorkspace?.name ?? '' })"
			:confirm-label="copy.removeConfirm"
			:cancel-label="copy.cancel"
			:close-label="copy.close"
			:loading="removingNow"
			:error="removeError"
			:return-focus="removeReturnFocus"
			@confirm="remove(removing)"
		/>
	</div>
</template>
