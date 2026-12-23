<script setup>
import { computed, ref, watch } from 'vue'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/vue-query'
import { Check } from 'lucide-vue-next'
import Avatar from '@/ui/Avatar.vue'
import Button from '@/ui/Button.vue'
import Dialog from '@/ui/Dialog.vue'
import SelectField from '@/ui/SelectField.vue'
import TextField from '@/ui/TextField.vue'
import { api, endsSession, errorMessage } from '@/lib/api'
import { fill } from '@/lib/fill'
import { toast } from '@/lib/toast'
import { useDebounced } from '@/lib/useDebounced'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { rolesUpTo } from './labels'
import { projectsCopy } from './copy'

const props = defineProps({ project: { type: Object, required: true } })
const open = defineModel('open', { type: Boolean, default: false })
const copy = projectsCopy.addPeople
const queryClient = useQueryClient()
const workspace = useWorkspaceStore()

const search = ref('')
const { settled, now } = useDebounced(search)
const picked = ref([])
const role = ref('member')
const saving = ref(false)
const formError = ref('')

watch(open, (isOpen) => {
	attempt += 1
	saving.value = false
	if (!isOpen) return
	search.value = ''
	now('')
	picked.value = []
	role.value = 'member'
	formError.value = ''
})

const people = useQuery({
	queryKey: computed(() => ['workspace', workspace.slug, 'projects', props.project.id, 'people', settled.value.trim()]),
	enabled: open,
	placeholderData: keepPreviousData,
	queryFn: async () => {
		const { data } = await api.get(`/api/projects/${props.project.id}/people`, { params: { search: settled.value.trim() || undefined } })
		return data.data
	},
})

function toggle(id) {
	picked.value = picked.value.includes(id) ? picked.value.filter((other) => other !== id) : [...picked.value, id]
}

// Each attempt carries a ticket. Closing and reopening the dialog starts a new
// one, so a late answer cannot report the wrong count or shut the new dialog.
let attempt = 0

async function add() {
	const ids = [...picked.value]
	const mine = ++attempt
	saving.value = true
	formError.value = ''
	try {
		await api.post(`/api/projects/${props.project.id}/members`, { user_ids: ids, role: role.value })
		queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'projects'] })
		if (mine !== attempt) return
		toast(ids.length === 1 ? copy.addedOne : fill(copy.addedMany, { count: ids.length }))
		open.value = false
	} catch (error) {
		if (endsSession(error) || mine !== attempt) return
		// A 422 here names a raw field ("The selected user ids.0 is invalid."),
		// which means nothing to the reader: someone they picked has just left.
		formError.value = error.response?.status === 422 ? copy.failed : errorMessage(error, copy.failed)
	} finally {
		if (mine === attempt) saving.value = false
	}
}
</script>

<template>
	<Dialog v-model:open="open" :title="copy.title" :description="copy.description" :close-label="copy.close" width="w-[560px]">
		<form class="mt-6 flex flex-col gap-5" @submit.prevent="add">
			<p v-if="formError" class="rounded-control bg-danger-soft px-4 py-3 text-[14px] text-danger-text" role="alert">{{ formError }}</p>
			<!-- The list filters as you type, so Enter here has no job but to
			     submit the form, which would add the picks instead of searching. -->
			<div @keydown.enter.prevent>
				<TextField v-model="search" :label="copy.search" autocomplete="off" />
			</div>

			<div class="h-[260px] overflow-y-auto rounded-control border border-border p-1.5">
				<div v-if="people.isPending.value" class="space-y-2">
					<div v-for="n in 4" :key="n" class="h-12 animate-pulse rounded-nav bg-surface-subtle" />
				</div>
				<p v-else-if="people.isError.value" class="p-4 text-secondary" role="alert">
					{{ copy.loadFailed }}
					<button type="button" class="font-semibold text-accent-text" @click="people.refetch()">{{ copy.retry }}</button>
				</p>
				<p v-else-if="people.data.value.length === 0" class="p-4 text-secondary">{{ settled.trim() ? copy.noMatch : copy.everyoneIn }}</p>
				<label
					v-for="person in people.data.value ?? []"
					v-else
					:key="person.id"
					class="flex cursor-pointer items-center gap-3 rounded-nav px-3 py-2 hover:bg-surface-subtle has-focus-visible:ring-2 has-focus-visible:ring-accent"
				>
					<input type="checkbox" class="sr-only" :checked="picked.includes(person.id)" @change="toggle(person.id)" />
					<Avatar :name="person.name" :src="person.avatar" size="sm" />
					<span class="min-w-0 flex-1 truncate font-bold text-text">{{ person.name }}</span>
					<Check v-if="picked.includes(person.id)" class="size-5 text-accent-text" stroke-width="3" aria-hidden="true" />
				</label>
			</div>

			<div>
				<p class="mb-2 text-[14px] font-bold text-text">{{ copy.role }}</p>
				<SelectField v-model="role" :options="rolesUpTo(project.me.role)" :aria-label="copy.role" class="w-full" />
			</div>

			<div class="flex justify-end gap-3">
				<Button variant="secondary" @click="open = false">{{ copy.cancel }}</Button>
				<Button type="submit" :loading="saving" :disabled="picked.length === 0">{{ picked.length > 1 ? fill(copy.submitMany, { count: picked.length }) : copy.submit }}</Button>
			</div>
		</form>
	</Dialog>
</template>
