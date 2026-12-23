<script setup>
import { computed, nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useQueryClient } from '@tanstack/vue-query'
import { UserMinus, UserPlus } from 'lucide-vue-next'
import Avatar from '@/ui/Avatar.vue'
import Button from '@/ui/Button.vue'
import ConfirmDialog from '@/ui/ConfirmDialog.vue'
import SelectField from '@/ui/SelectField.vue'
import { api, endsSession, errorMessage } from '@/lib/api'
import { fill } from '@/lib/fill'
import { toast } from '@/lib/toast'
import { useAuthStore } from '@/stores/useAuthStore'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import AddPeopleDialog from './AddPeopleDialog.vue'
import { ROLE_LABELS, rolesUpTo } from './labels'
import { projectsCopy } from './copy'

const props = defineProps({ project: { type: Object, required: true } })
const copy = projectsCopy.people
const auth = useAuthStore()
const workspace = useWorkspaceStore()
const router = useRouter()
const queryClient = useQueryClient()

const editable = computed(() => props.project.me.can_manage && !props.project.archived_at)
const addOpen = ref(false)

/** An admin may not touch an owner; the API refuses it too. */
const mayManage = (person) => editable.value && (person.role !== 'owner' || props.project.me.role === 'owner')
const isMe = (person) => person.id === auth.user?.id

const refresh = () => queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'projects'] })

// The row whose role is being saved. Two quick changes on one person would
// otherwise race, and the list would settle on whichever answer came back last.
const changing = ref(null)

async function changeRole(person, role) {
	changing.value = person.id
	try {
		await api.patch(`/api/projects/${props.project.id}/members/${person.id}`, { role })
		toast(fill(copy.roleChanged, { name: person.name, role: ROLE_LABELS[role].label }))
		// Lowering your own role takes this very select away, and focus would go
		// with it. Move it to the heading, which stays whatever the new role is.
		if (isMe(person)) await nextTick().then(() => heading.value?.focus())
	} catch (error) {
		if (endsSession(error)) return
		toast(errorMessage(error, copy.failed), 'error')
	} finally {
		changing.value = null
	}
	refresh()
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

// The button this dialog was opened from is gone once the person is removed, so
// focus would fall to the page. It goes back to that button when the removal
// failed, and to the heading when it worked.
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
</script>

<template>
	<section class="rounded-card border border-border bg-surface p-7 shadow-card max-md:p-5">
		<div class="flex items-center justify-between gap-3">
			<h2 ref="heading" tabindex="-1" class="text-[20px] font-extrabold tracking-[-0.02em] text-text outline-none">{{ copy.title }}</h2>
			<Button v-if="editable" variant="secondary" @click="addOpen = true">
				<UserPlus class="size-[18px]" aria-hidden="true" />
				{{ copy.add }}
			</Button>
		</div>

		<ul class="mt-4 divide-y divide-divider">
			<li v-for="person in project.members" :key="person.id" class="flex items-center gap-3 py-3">
				<Avatar :name="person.name" :src="person.avatar" size="sm" />
				<div class="min-w-0 flex-1">
					<p class="truncate font-bold text-text">{{ person.name }}</p>
					<p v-if="person.title" class="truncate text-[14px] text-muted">{{ person.title }}</p>
				</div>
				<SelectField
					v-if="mayManage(person)"
					:model-value="person.role"
					:options="rolesUpTo(project.me.role)"
					:aria-label="fill(copy.roleOf, { name: person.name })"
					:disabled="changing === person.id"
					class="w-[120px] !text-[14px]"
					@update:model-value="(role) => changeRole(person, role)"
				/>
				<span v-else class="text-[14px] text-secondary">{{ ROLE_LABELS[person.role].label }}</span>
				<button
					v-if="mayManage(person) || isMe(person)"
					type="button"
					:data-remove-for="person.id"
					:aria-label="isMe(person) ? copy.leave : fill(copy.removeName, { name: person.name })"
					:title="isMe(person) ? copy.leave : copy.remove"
					class="flex size-10 items-center justify-center rounded-nav text-muted hover:bg-danger-soft hover:text-danger-text"
					@click="askRemove(person)"
				>
					<UserMinus class="size-[18px]" aria-hidden="true" />
				</button>
			</li>
		</ul>

		<AddPeopleDialog v-model:open="addOpen" :project="project" />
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
	</section>
</template>
