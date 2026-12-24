<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { Lock, MoreHorizontal, RotateCcw, Search, SearchX, X } from 'lucide-vue-next'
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
import { roleTone } from '@/features/roles/tone'
import MemberPanel from './MemberPanel.vue'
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

// The role comes from the URL (?role=), set by the role blocks above the tabs.
// 'active' or 'deactivated' for the status; 'all' leaves it out.
const route = useRoute()
const router = useRouter()
const roleFilter = computed(() => route.query.role ?? 'all')
const statusFilter = ref('all')
const filtered = computed(() => roleFilter.value !== 'all' || statusFilter.value !== 'all')
const filteredRole = computed(() => (roles.value ?? []).find((role) => String(role.id) === roleFilter.value) ?? null)

function clearRole() {
	router.replace({ query: { ...route.query, role: undefined } })
}

// A button press needs no pause: empty everything at once so the list is back now.
function clearFilters() {
	search.value = ''
	searchNow('')
	clearRole()
	statusFilter.value = 'all'
}

const statusFilterOptions = [
	{ value: 'all', label: copy.allStatuses },
	{ value: 'active', label: copy.active },
	{ value: 'deactivated', label: copy.deactivated },
]

const { data, isPending, isError, isPlaceholderData, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useMembers({
	search: searched,
	role: roleFilter,
	status: statusFilter,
})

const members = computed(() => data.value?.pages.flatMap((page) => page.data) ?? [])

// What a search or filter found, said aloud: the focus stays on the control, so
// nothing else would. Silent until the list has been narrowed or widened once.
const narrowed = ref(false)
watch([searched, roleFilter, statusFilter], () => (narrowed.value = true))
const listStatus = computed(() => {
	// While the next answer is on its way, the rows on screen are the old ones.
	if (!narrowed.value || isPending.value || isPlaceholderData.value || isError.value) return ''
	const count = members.value.length
	if (count === 0) return searched.value ? fill(copy.noMatchTitle, { search: searched.value }) : copy.noFilterMatchTitle
	if (hasNextPage.value) return fill(copy.shownSoFar, { count })
	return count === 1 ? copy.shownOne : fill(copy.shown, { count })
})

const joined = (member) => copy.joined.replace('{date}', formatDate(member.joined_at, auth.user?.preferences))

const roleOptions = computed(() => grantableRoles.value.map((role) => ({ value: String(role.id), label: role.label })))

/** Whether the row's actions (access, removal) are offered for this person. */
const manageable = (member) =>
	can('members.manage') && !member.is_owner && member.id !== auth.user?.id && grantable(member.role)

/** The role becomes a dropdown only when there is a role to pick. */
const roleEditable = (member) => manageable(member) && roleOptions.value.length > 0

/** The member whose details are open beside the list (?member=), if they are in the list. */
const selected = computed(() => members.value.find((member) => String(member.id) === route.query.member) ?? null)
const selectedRole = computed(() => (roles.value ?? []).find((role) => role.id === selected.value?.role?.id) ?? null)

function openMember(member) {
	router.replace({ query: { ...route.query, member: String(member.id) } })
}

// Focus goes back to the name that opened the panel. Not before the panel is
// gone: as a sheet it would pull focus straight back.
async function closeMember() {
	const id = selected.value?.id
	await router.replace({ query: { ...route.query, member: undefined } })
	await nextTick()
	document.querySelector(`[data-open-for="${id}"]`)?.focus()
}

// The panel fits beside the list from 896px (56rem) of room. Below that it is a
// sheet, which has to be a real dialog, so CSS alone cannot make the switch.
const row = ref(null)
const narrow = ref(false)
watch(
	row,
	(element, _, onCleanup) => {
		if (!element) return
		const measure = () => {
			narrow.value = element.clientWidth < 56 * parseFloat(getComputedStyle(document.documentElement).fontSize)
		}
		measure()
		const observer = new ResizeObserver(measure)
		observer.observe(element)
		onCleanup(() => observer.disconnect())
	},
	{ flush: 'post' },
)

const toneOf = (member) => roleTone(member.role, member.is_owner)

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
	// Whether someone is active decides who a task can be given to, and that answer
	// travels with the project and with each task, not with this list.
	onSettled: () =>
		Promise.all([
			queryClient.invalidateQueries({ queryKey: membersKey() }),
			queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'projects'] }),
			queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'tasks'] }),
		]),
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
const removeReturnFocus = () => {
	// Asked from the sheet, which still holds focus: the dialog's own default puts
	// it back on the panel's Remove button. The row behind is out of reach.
	if (askedId !== null && narrow.value && selected.value) return null
	return (askedId !== null && document.querySelector(`[data-actions-for="${askedId}"]`)) || searchInput.value
}

/** Whether the dialog still asks about this member. */
const asksAbout = (member) => removing.value?.id === member.id

const { mutate: remove, isPending: removingNow } = useMutation({
	mutationFn: (member) => api.delete(`/api/members/${member.id}`),
	onSuccess: async (_, member) => {
		toast(fill(copy.removed, { name: member.name }))
		// Their panel goes first, or as a sheet it would keep focus away from the search box.
		if (route.query.member === String(member.id)) {
			await router.replace({ query: { ...route.query, member: undefined } })
		}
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
		// Leaving the workspace now takes their task assignments with it.
		queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'projects'] })
		queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'tasks'] })
	},
})
</script>

<template>
	<div>
		<!-- Always here: a live region has to exist before its text changes. -->
		<p class="sr-only" role="status">{{ listStatus }}</p>

		<div class="mb-4 flex flex-wrap items-center gap-3 @max-xl:flex-col @max-xl:items-stretch">
			<label class="relative block w-[340px] @max-xl:w-full">
				<span class="sr-only">{{ copy.search }}</span>
				<Search class="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
				<input
					ref="searchInput"
					v-model="search"
					type="search"
					:placeholder="copy.search"
					class="h-11 w-full rounded-control border border-border-strong bg-surface pr-4 pl-11 text-[16px] text-text placeholder:text-muted"
				/>
			</label>

			<SelectField
				v-model="statusFilter"
				:options="statusFilterOptions"
				:aria-label="copy.statusFilter"
				class="w-[184px] @max-xl:w-full"
			/>

			<button
				v-if="filteredRole"
				type="button"
				:aria-label="fill(copy.showEveryRole, { role: filteredRole.label })"
				class="flex h-9 items-center gap-1.5 rounded-full pr-2.5 pl-3.5 text-[14px] font-extrabold"
				:class="[roleTone(filteredRole).bg, roleTone(filteredRole).fg]"
				@click="clearRole"
			>
				{{ fill(copy.onlyRole, { role: filteredRole.label }) }}
				<X class="size-4" stroke-width="2.6" aria-hidden="true" />
			</button>

			<!-- Only when something is narrowing the list; pushed to the row's right end. -->
			<Button v-if="search || filtered" variant="ghost" class="ml-auto @max-xl:ml-0" @click="clearFilters">
				<RotateCcw class="size-4" aria-hidden="true" />
				{{ copy.resetFilters }}
			</Button>
		</div>

		<div v-if="isPending" class="space-y-2">
			<div v-for="n in 4" :key="n" class="h-16 animate-pulse rounded-card bg-surface-subtle" />
		</div>

		<div v-else-if="isError" class="panel rounded-card bg-surface p-8">
			<h2 class="text-[20px] font-extrabold text-text">{{ copy.errorTitle }}</h2>
			<button class="mt-4 text-[15px] font-bold text-accent-text" @click="refetch()">{{ copy.retry }}</button>
		</div>

		<div v-else-if="members.length === 0" class="flex flex-col items-center rounded-card bg-surface-raised px-8 py-14 text-center">
			<div class="flex size-12 items-center justify-center rounded-card bg-accent-soft">
				<SearchX class="size-6 text-accent-soft-text" aria-hidden="true" />
			</div>
			<h2 class="mt-5 max-w-[520px] text-[20px] font-extrabold break-words text-text">
				{{ searched ? fill(copy.noMatchTitle, { search: searched }) : copy.noFilterMatchTitle }}
			</h2>
			<p class="mt-2 max-w-[420px] text-secondary">{{ searched && !filtered ? copy.noMatchBody : copy.noFilterMatchBody }}</p>
			<Button class="mt-6" @click="clearFilters">
				{{ filtered ? copy.clearFilters : copy.clearSearch }}
			</Button>
		</div>

		<!-- The list, and beside it the open member. Below 896px of room the details slide over as a sheet. -->
		<div v-else ref="row" class="flex items-start gap-6">
			<!-- Load more sits with the list, so Tab reaches it before the panel beside it. -->
			<div class="min-w-0 flex-1">
				<ul class="@container">
					<li
						v-for="member in members"
						:key="member.id"
						class="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-1 rounded-card px-2.5 py-2 hover:bg-row-hover"
						:class="selected?.id === member.id ? 'bg-surface-raised ring-2 ring-accent ring-inset hover:bg-surface-raised' : ''"
					>
						<button
							type="button"
							:data-open-for="member.id"
							:aria-label="fill(copy.open, { name: member.name })"
							:aria-expanded="selected?.id === member.id"
							class="flex min-w-0 flex-1 items-center gap-3.5 rounded-control p-1 text-left @max-xl:basis-[calc(100%-60px)]"
							@click="openMember(member)"
						>
							<Avatar :name="member.name" :src="member.avatar" :tone="`${toneOf(member).bg} ${toneOf(member).fg}`" />
							<span class="min-w-0">
								<span class="flex items-center gap-2 text-[15px] font-bold" :class="member.is_active ? 'text-text' : 'text-muted'">
									<span class="truncate">{{ member.name }}</span>
									<span v-if="member.id === auth.user?.id" class="shrink-0 font-normal text-muted">{{ copy.you }}</span>
								</span>
								<span class="block truncate text-[13px] text-muted">{{ member.email }}</span>
							</span>
						</button>

						<span class="w-[136px] shrink-0 @max-xl:order-last @max-xl:ml-[62px] @max-xl:w-auto">
							<span
								class="inline-flex h-8 max-w-full items-center gap-1.5 rounded-chip px-3 text-[13px] font-extrabold"
								:class="[toneOf(member).bg, toneOf(member).fg]"
							>
								<Lock v-if="member.is_owner" class="size-3.5 shrink-0" aria-hidden="true" />
								<span class="truncate">{{ member.is_owner ? copy.owner : (member.role?.label ?? copy.noRole) }}</span>
							</span>
						</span>

						<!-- The word, not just the colour, says which state it is. -->
						<span
							class="flex w-[116px] shrink-0 items-center gap-2 text-[13px] font-bold @max-xl:order-last @max-xl:w-auto"
							:class="member.is_active ? 'text-success-text' : 'text-muted'"
						>
							<span class="size-[9px] rounded-[3px]" :class="member.is_active ? 'bg-success' : 'bg-border-strong'" aria-hidden="true" />
							{{ member.is_active ? copy.active : copy.deactivated }}
						</span>

						<span v-if="!selected" class="w-[140px] shrink-0 text-[13px] text-muted @max-3xl:hidden">{{ joined(member) }}</span>

						<div class="flex w-10 shrink-0 justify-end">
							<DropdownMenuRoot v-if="manageable(member)">
								<DropdownMenuTrigger
									:aria-label="fill(copy.actions, { name: member.name })"
									:data-actions-for="member.id"
									class="flex size-10 items-center justify-center rounded-nav text-muted hover:bg-surface-subtle hover:text-text"
								>
									<MoreHorizontal class="size-5" aria-hidden="true" />
								</DropdownMenuTrigger>
								<DropdownMenuPortal>
									<DropdownMenuContent
										align="end"
										:side-offset="6"
										class="z-50 w-[200px] rounded-control border border-border bg-surface p-1.5 shadow-popover"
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

				<div v-if="hasNextPage" class="mt-4 flex justify-center">
					<Button variant="secondary" :loading="isFetchingNextPage" @click="fetchNextPage()">{{ copy.loadMore }}</Button>
				</div>
			</div>

			<MemberPanel
				v-if="selected"
				:member="selected"
				:role="selectedRole"
				:role-options="roleOptions"
				:role-editable="roleEditable(selected)"
				:manageable="manageable(selected)"
				:changing-role="changingRole && roleChange?.member.id === selected.id"
				:sheet="narrow"
				@close="closeMember"
				@change-role="(roleId) => changeRole({ member: selected, roleId })"
				@toggle-access="setAccess({ member: selected, isActive: !selected.is_active })"
				@remove="askRemove(selected)"
			/>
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
