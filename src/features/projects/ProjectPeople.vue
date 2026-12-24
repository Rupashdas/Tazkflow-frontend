<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/vue-query'
import {
	AutocompleteAnchor,
	AutocompleteContent,
	AutocompleteInput,
	AutocompleteItem,
	AutocompleteRoot,
	AutocompleteViewport,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuItemIndicator,
	DropdownMenuLabel,
	DropdownMenuPortal,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuRoot,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from 'reka-ui'
import { Check, MoreHorizontal, Plus, Search } from 'lucide-vue-next'
import Avatar from '@/ui/Avatar.vue'
import ConfirmDialog from '@/ui/ConfirmDialog.vue'
import { api, endsSession, errorMessage } from '@/lib/api'
import { fill } from '@/lib/fill'
import { toast } from '@/lib/toast'
import { TONES } from '@/lib/tones'
import { useDebounced } from '@/lib/useDebounced'
import { useAuthStore } from '@/stores/useAuthStore'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { ROLE_LABELS, rolesUpTo } from './labels'
import { projectsCopy } from './copy'

const props = defineProps({ project: { type: Object, required: true } })
const copy = projectsCopy.people
const auth = useAuthStore()
const workspace = useWorkspaceStore()
const router = useRouter()
const queryClient = useQueryClient()

const editable = computed(() => props.project.me.can_manage && !props.project.archived_at)

/** An admin may not touch an owner; the API refuses it too. */
const mayManage = (person) => editable.value && (person.role !== 'owner' || props.project.me.role === 'owner')
const isMe = (person) => person.id === auth.user?.id

/**
 * Owner is not one of the everyday choices: handing someone full control is
 * asked for separately below. Someone who already is an owner still sees it,
 * fixed, so the menu says what they are rather than showing nothing chosen.
 */
function roleChoices(person) {
	const choices = rolesUpTo(props.project.me.role).filter((role) => role.value !== 'owner')
	return person.role === 'owner' ? [{ value: 'owner', ...ROLE_LABELS.owner, fixed: true }, ...choices] : choices
}

// Only an owner may make one — the API refuses anyone else — and someone who
// is already an owner has nothing to be given.
const mayMakeOwner = (person) => editable.value && props.project.me.role === 'owner' && person.role !== 'owner'

// A task opened on its own is cached apart from its project, and losing a member
// now clears their assignments, so that copy is out of date too.
const refresh = () =>
	Promise.all([
		queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'projects'] }),
		queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'tasks'] }),
	])

// The row whose role is being saved. Two quick changes on one person would
// otherwise race, and the list would settle on whichever answer came back last.
const changing = ref(null)

async function changeRole(person, role) {
	changing.value = person.id
	try {
		await api.patch(`/api/projects/${props.project.id}/members/${person.id}`, { role })
		toast(fill(copy.roleChanged, { name: person.name, role: ROLE_LABELS[role].label }))
		// Lowering your own role takes the role choices out of your menu. Move focus
		// to the heading, which stays whatever the new role is.
		if (isMe(person)) await nextTick().then(() => heading.value?.focus())
	} catch (error) {
		if (endsSession(error)) return
		toast(errorMessage(error, copy.failed), 'error')
	} finally {
		changing.value = null
	}
	refresh()
}

const search = ref('')
const { settled, now } = useDebounced(search)
const suggesting = ref(false)
const autocomplete = ref(null)
const searchInput = ref(null)

const people = useQuery({
	queryKey: computed(() => ['workspace', workspace.slug, 'projects', props.project.id, 'people', settled.value.trim()]),
	enabled: suggesting,
	placeholderData: keepPreviousData,
	queryFn: async () => {
		const { data } = await api.get(`/api/projects/${props.project.id}/people`, { params: { search: settled.value.trim() || undefined } })
		return data.data
	},
})

// The API leaves members out, but an answer cached before someone was added
// still has them until it is fetched again.
const suggestions = computed(() => {
	const members = new Set(props.project.members.map((member) => member.id))
	return (people.data.value ?? []).filter((person) => !members.has(person.id))
})

// Reka highlights the first match as you type, but these matches arrive later,
// and Enter needs one highlighted.
watch(suggestions, () => autocomplete.value?.highlightFirstItem?.(), { flush: 'post' })

// People whose add is still on its way, so none of them can be added twice.
const adding = ref([])

async function add(person) {
	// No guard on how fresh the matches are: this is handed the very row that is
	// on screen, so the mouse and Enter add the same person, and a press that
	// quietly did nothing would read as the field being broken.
	if (adding.value.includes(person.id)) return
	adding.value.push(person.id)
	// Focus stays in the field, so the next name can be typed straight away.
	search.value = ''
	now('')
	suggesting.value = false
	try {
		await api.post(`/api/projects/${props.project.id}/members`, { user_ids: [person.id], role: 'member' })
		toast(copy.addedOne)
	} catch (error) {
		if (endsSession(error)) return
		// A 422 here names a raw field ("The selected user ids.0 is invalid."),
		// which means nothing to the reader: that person has just left.
		toast(error.response?.status === 422 ? copy.addFailed : errorMessage(error, copy.addFailed), 'error')
	}
	// Held until the list has caught up, or they could be chosen again meanwhile.
	await refresh()
	adding.value = adding.value.filter((id) => id !== person.id)
}

// The first Escape closes the matches (Reka does that); with them already
// closed, the next one empties the field.
function clearSearch() {
	if (suggesting.value) return
	search.value = ''
	now('')
}

function retry() {
	people.refetch()
	// The button goes away while loading, and would take focus with it.
	searchInput.value?.$el.focus()
}

const leaving = ref(null) // the person about to be removed
const confirmOpen = ref(false)
const removing = ref(false)
const removeError = ref('')

// Each removal carries a ticket, and opening the dialog on someone else starts
// a new one. Esc, the X and the overlay all close the dialog while a request is
// still in flight, so without this an answer about one person could close
// another person's dialog, name them in the toast, and — if that person is you
// — announce that you left and send you away when you had not.
let attempt = 0

// The dialog opens from a menu item that is gone by the time it closes. Focus goes
// back to that row's ⋯ button when the removal failed, and to the heading when it
// worked, because the row is gone then.
const heading = ref(null)
let askedId = null
const returnFocus = () => (askedId !== null && document.querySelector(`[data-remove-for="${askedId}"]`)) || heading.value

function askRemove(person) {
	askedId = person.id
	attempt += 1
	leaving.value = person
	removeError.value = ''
	removing.value = false
	confirmOpen.value = true
}

async function remove() {
	const person = leaving.value
	const mine = ++attempt
	removing.value = true
	try {
		await api.delete(`/api/projects/${props.project.id}/members/${person.id}`)
		if (mine !== attempt) return
		// The row is still on screen until the refetch lands, so asking for that
		// button back would focus it a moment before it is removed, and focus would
		// end up on the page. The heading is still there afterwards.
		askedId = null
		confirmOpen.value = false
		toast(isMe(person) ? copy.left : fill(copy.removed, { name: person.name }))
		if (isMe(person)) await router.push(`/${workspace.slug}/projects`)
		refresh()
	} catch (error) {
		if (endsSession(error) || mine !== attempt) return
		const said = errorMessage(error, copy.failed)
		// Esc, the X and the overlay can close the dialog while this is in flight.
		// The message has nowhere to show then, so it is said out loud instead.
		if (confirmOpen.value) removeError.value = said
		else toast(said, 'error')
		// A refusal usually means this list is out of date: someone else has
		// already removed them, or their role moved under us.
		refresh()
	} finally {
		if (mine === attempt) removing.value = false
	}
}

// A project may have several owners, and leaving is only allowed once there is
// another one, so this is how you hand a project on. It is asked first because
// an owner can delete the project, and only an owner can undo it.
const promoting = ref(null)
const ownerOpen = ref(false)
const ownerFocus = () => (promoting.value && document.querySelector(`[data-remove-for="${promoting.value.id}"]`)) || heading.value

function askOwner(person) {
	promoting.value = person
	ownerOpen.value = true
}

// The change itself goes through changeRole like every other role change, so
// there is one path for it and one place a refusal is said.
function makeOwner() {
	const person = promoting.value
	ownerOpen.value = false
	changeRole(person, 'owner')
}
</script>

<template>
	<section class="panel flex flex-col rounded-card bg-surface p-7 max-md:p-5">
		<h2 ref="heading" tabindex="-1" class="text-[12px] font-extrabold tracking-[0.1em] uppercase text-muted outline-none">{{ copy.title }}</h2>

		<div v-if="editable" class="mt-4">
			<!-- The API does the searching; Reka must not filter its answer again. -->
			<AutocompleteRoot
				ref="autocomplete"
				v-model="search"
				v-model:open="suggesting"
				ignore-filter
				open-on-focus
				open-on-click
			>
				<AutocompleteAnchor class="group flex h-11 items-center gap-2.5 rounded-control border border-transparent bg-surface-subtle px-3 focus-within:border-accent focus-within:bg-surface focus-within:ring-3 focus-within:ring-accent-soft">
					<Plus class="size-[18px] shrink-0 text-muted group-focus-within:hidden" aria-hidden="true" />
					<Search class="hidden size-[18px] shrink-0 text-muted group-focus-within:block" aria-hidden="true" />
					<!-- The ring is drawn by the bar around it, not by the input. -->
					<AutocompleteInput
						ref="searchInput"
						:aria-label="copy.add"
						:placeholder="copy.addHint"
						class="h-full min-w-0 flex-1 bg-transparent text-[14px] text-text !outline-none placeholder:text-muted"
						@keydown.esc="clearSearch"
					/>
				</AutocompleteAnchor>

				<AutocompleteContent
					position="popper"
					:side-offset="6"
					:aria-label="copy.add"
					class="z-50 w-[var(--reka-combobox-trigger-width)] rounded-control border border-border bg-surface p-1.5 shadow-popover"
				>
					<AutocompleteViewport class="max-h-[260px]">
						<div v-if="people.isPending.value" class="space-y-2">
							<div v-for="n in 3" :key="n" class="h-12 animate-pulse rounded-nav bg-surface-subtle" />
						</div>
						<p v-else-if="people.isError.value" class="p-3 text-[14px] text-secondary" role="alert">
							{{ copy.addLoadFailed }}
							<button type="button" class="font-semibold text-accent-text" @mousedown.prevent @click="retry">{{ copy.retry }}</button>
						</p>
						<p v-else-if="suggestions.length === 0" class="p-3 text-[14px] text-secondary">{{ settled.trim() ? copy.noMatch : copy.everyoneIn }}</p>
						<template v-else>
							<!-- select is prevented so Reka does not write the choice into the field. -->
							<AutocompleteItem
								v-for="person in suggestions"
								:key="person.id"
								:value="person.id"
								:text-value="person.name"
								:disabled="adding.includes(person.id)"
								class="flex cursor-pointer items-center gap-3 rounded-nav px-3 py-2 outline-none data-disabled:cursor-default data-disabled:opacity-60 data-highlighted:bg-accent-soft"
								@mousedown.prevent
								@select.prevent="add(person)"
							>
								<Avatar :name="person.name" :src="person.avatar" size="sm" />
								<span class="min-w-0 flex-1 truncate font-bold text-text">{{ person.name }}</span>
								<span class="text-[12px] font-bold text-muted">{{ fill(copy.addAs, { role: ROLE_LABELS.member.label }) }}</span>
							</AutocompleteItem>
						</template>
					</AutocompleteViewport>
				</AutocompleteContent>
			</AutocompleteRoot>
		</div>

		<ul class="divide-y divide-divider" :class="editable ? 'mt-1.5' : 'mt-4'">
			<li v-for="person in project.members" :key="person.id" class="flex items-center gap-3 py-3">
				<Avatar :name="person.name" :src="person.avatar" size="sm" />
				<div class="min-w-0 flex-1">
					<p class="truncate font-bold text-text">{{ person.name }}</p>
					<p v-if="person.title" class="truncate text-[14px] text-muted">{{ person.title }}</p>
				</div>
				<span
					class="inline-flex h-6 shrink-0 items-center rounded-chip px-2 text-[13px] font-bold"
					:class="[TONES[ROLE_LABELS[person.role].tone].bg, TONES[ROLE_LABELS[person.role].tone].fg]"
				>
					{{ ROLE_LABELS[person.role].label }}
				</span>
				<!-- Kept when there is no menu, so the chips stay in one column. -->
				<div class="flex w-10 shrink-0 justify-end">
					<DropdownMenuRoot v-if="mayManage(person) || isMe(person)">
						<DropdownMenuTrigger
							:aria-label="fill(copy.actions, { name: person.name })"
							:data-remove-for="person.id"
							class="flex size-10 items-center justify-center rounded-nav text-muted hover:bg-surface-subtle hover:text-text"
						>
							<MoreHorizontal class="size-5" aria-hidden="true" />
						</DropdownMenuTrigger>
						<DropdownMenuPortal>
							<!-- With the hints the menu is tall, so it keeps clear of the window
							     edges and scrolls rather than running off the top. -->
							<DropdownMenuContent
								align="end"
								:side-offset="6"
								:collision-padding="16"
								class="z-50 max-h-[var(--reka-dropdown-menu-content-available-height)] w-[270px] overflow-y-auto rounded-control border border-border bg-surface p-1.5 shadow-popover"
							>
								<template v-if="mayManage(person)">
									<DropdownMenuLabel class="px-3 py-2 text-[13px] font-bold text-muted">{{ copy.role }}</DropdownMenuLabel>
									<!-- Reka reports a pick of the current role too; that is not a change. -->
									<DropdownMenuRadioGroup
										:model-value="person.role"
										:aria-label="fill(copy.roleOf, { name: person.name })"
										@update:model-value="(role) => role !== person.role && changeRole(person, role)"
									>
										<DropdownMenuRadioItem
											v-for="role in roleChoices(person)"
											:key="role.value"
											:value="role.value"
											:disabled="changing === person.id || role.fixed"
											class="flex cursor-pointer items-start gap-2 rounded-nav px-3 py-2.5 text-[15px] text-text outline-none data-disabled:cursor-default data-disabled:opacity-60 data-highlighted:bg-surface-subtle"
										>
											<span class="min-w-0 flex-1">
												<span class="block font-bold">{{ role.label }}</span>
												<!-- A role is a grant of power, so each one says what it lets someone
												     do, the way the select this menu replaced did. -->
												<span class="mt-0.5 block text-[13px] leading-snug text-muted">{{ role.hint }}</span>
											</span>
											<DropdownMenuItemIndicator class="mt-0.5 shrink-0">
												<Check class="size-4 text-accent-soft-text" aria-hidden="true" />
											</DropdownMenuItemIndicator>
										</DropdownMenuRadioItem>
									</DropdownMenuRadioGroup>
									<DropdownMenuSeparator class="my-1.5 h-px bg-divider" />
									<!-- Not one of the roles above: it gives away everything, so it is
									     asked for on its own and confirmed. -->
									<template v-if="mayMakeOwner(person)">
										<DropdownMenuItem
											class="cursor-pointer rounded-nav px-3 py-2.5 text-[15px] text-text outline-none data-highlighted:bg-surface-subtle"
											@select="askOwner(person)"
										>
											{{ copy.makeOwner }}
										</DropdownMenuItem>
										<DropdownMenuSeparator class="my-1.5 h-px bg-divider" />
									</template>
								</template>
								<DropdownMenuItem
									class="cursor-pointer rounded-nav px-3 py-2.5 text-[15px] text-danger-text outline-none data-highlighted:bg-danger-soft"
									@select="askRemove(person)"
								>
									{{ isMe(person) ? copy.leave : copy.remove }}
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenuPortal>
					</DropdownMenuRoot>
				</div>
			</li>
		</ul>

		<ConfirmDialog
			v-if="leaving"
			v-model:open="confirmOpen"
			:title="isMe(leaving) ? copy.leaveTitle : fill(copy.removeTitle, { name: leaving.name })"
			:body="isMe(leaving) ? copy.leaveBody : copy.removeBody"
			:confirm-label="isMe(leaving) ? copy.leave : copy.remove"
			:cancel-label="copy.cancel"
			:close-label="copy.close"
			:loading="removing"
			:error="removeError"
			:return-focus="returnFocus"
			@confirm="remove"
		/>

		<ConfirmDialog
			v-if="promoting"
			v-model:open="ownerOpen"
			:title="fill(copy.makeOwnerTitle, { name: promoting.name })"
			:body="copy.makeOwnerBody"
			:confirm-label="copy.makeOwner"
			:cancel-label="copy.cancel"
			:close-label="copy.close"
			confirm-variant="primary"
			:return-focus="ownerFocus"
			@confirm="makeOwner"
		/>
	</section>
</template>
